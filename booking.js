// بيانات المساقات والمحاضرين وأيام المناقشة
const ahmad = {
    name: "د. أحمد علي",
    days: [
        { date: "10 يناير 2027", name: "الأحد" },
        { date: "11 يناير 2027", name: "الاثنين" }
    ]
};

const sara = {
    name: "د. سارة محمود",
    days: [
        { date: "10 يناير 2027", name: "الأحد" },
        { date: "12 يناير 2027", name: "الثلاثاء" }
    ]
};

const mohammad = {
    name: "د. محمد حسن",
    days: [
        { date: "12 يناير 2027", name: "الثلاثاء" },
        { date: "13 يناير 2027", name: "الأربعاء" }
    ]
};

const courses = [
    { code: "MIS 231", name: "برمجة صفحات الويب", teachers: [ahmad, sara] },
    { code: "MIS 232", name: "قواعد البيانات", teachers: [sara, mohammad] },
    { code: "MIS 331", name: "تحليل وتصميم النظم", teachers: [ahmad, mohammad] }
];

// الأوقات بالدقائق من بداية اليوم
const work = {
    start: 8 * 60,
    end: 15 * 60,
    breakStart: 11 * 60,
    breakEnd: 12 * 60,
    duration: 20
};

let course, teacher, day;
let selectedTime = "";
let step = 0;

const steps = document.querySelectorAll("nav button");
const back = document.querySelector(".back");
const title = document.getElementById("title");
const info = document.getElementById("info");
const choices = document.getElementById("choices");
const schedule = document.getElementById("schedule");
const slots = document.getElementById("slots");
const hint = document.getElementById("hint");
const form = document.getElementById("bookingForm");
const success = document.getElementById("success");
const warning = document.getElementById("warning");

// عرض البطاقات والتنقل بين المراحل
function addCard(type, name, details, action, choose) {
    const button = document.createElement("button");
    button.classList.add(type);
    button.innerHTML = `
        <strong>${name}</strong>
        <span>${details}</span>
        <span class="btn">${action}</span>
    `;
    button.addEventListener("click", choose);
    choices.appendChild(button);
}

function showStep(number) {
    step = number;
    steps.forEach(function(button, i) {
        button.disabled = i >= step;
        button.classList.remove("active");
    });
    steps[step].classList.add("active");

    back.hidden = step === 0;
    back.textContent = ["", "العودة إلى المساقات", "العودة إلى المحاضرين", "العودة إلى الأيام"][step];
    choices.innerHTML = "";
    choices.hidden = step === 3;
    schedule.hidden = step !== 3;
    warning.textContent = "";

    if (step === 0) {
        title.textContent = "اختر المساق";
        info.textContent = "";
        courses.forEach(function(item) {
            const names = item.teachers.map(function(t) { return t.name; });
            addCard("course", item.name, item.code + "<br>" + names.join("، "), "اختيار المساق", function() {
                course = item;
                showStep(1);
            });
        });
    } else if (step === 1) {
        title.textContent = "اختر المحاضر";
        info.textContent = course.name;
        course.teachers.forEach(function(item) {
            addCard("teacher", item.name, "عدد أيام المناقشة " + item.days.length, "اختيار المحاضر", function() {
                teacher = item;
                showStep(2);
            });
        });
    } else if (step === 2) {
        title.textContent = "اختر يوم المناقشة";
        info.textContent = course.name + "، " + teacher.name;
        const bookings = readBookings();
        teacher.days.forEach(function(item) {
            const times = getTimes(item.date, bookings);
            const free = times.filter(function(t) { return !t.booked; });
            let text = free.length + " فترة متاحة";
            if (!bookings) {
                text = "تعذّر قراءة الحجوزات";
            }
            addCard("day", item.name + " " + item.date, text, "عرض المواعيد", function() {
                day = item;
                showStep(3);
            });
        });
    } else {
        title.textContent = "اختر موعد المناقشة";
        info.textContent = course.name + "، " + teacher.name + "، " + day.name + " " + day.date;
        document.getElementById("duration").textContent = work.duration + " دقيقة لكل فترة";
        selectedTime = "";
        form.reset();
        clearErrors();
        form.hidden = true;
        success.hidden = true;
        hint.hidden = false;
        showTimes();
    }
}

steps.forEach(function(button, i) {
    button.addEventListener("click", function() {
        showStep(i);
    });
});

back.addEventListener("click", function() {
    showStep(step - 1);
});

document.getElementById("newBooking").addEventListener("click", function() {
    showStep(0);
});

// تحويل الدقائق إلى ساعات ودقائق
function formatTime(minutes) {
    let h = Math.floor(minutes / 60);
    let m = minutes % 60;
    if (h < 10) h = "0" + h;
    if (m < 10) m = "0" + m;
    return h + ":" + m;
}

function readBookings() {
    try {
        const data = localStorage.getItem("projectBookings");
        if (data === null) return [];
        const list = JSON.parse(data);
        if (Array.isArray(list) && !list.includes(null)) return list;
    } catch (error) {
        return null;
    }
    return null;
}

// نتحقق من المحاضر واليوم حتى لو كان المساق مختلفًا
function getTimes(date, bookings) {
    const times = [];
    if (!bookings || work.duration <= 0) return times;

    for (let start = work.start; start + work.duration <= work.end; start += work.duration) {
        const end = start + work.duration;
        if (start < work.breakEnd && end > work.breakStart) continue;

        const text = formatTime(start) + " - " + formatTime(end);
        const conflicts = bookings.filter(function(item) {
            return item.teacher === teacher.name && item.date === date &&
                   start < item.end && end > item.start;
        });
        times.push({ start: start, end: end, text: text, booked: conflicts.length > 0 });
    }
    return times;
}

function showTimes() {
    slots.innerHTML = "";
    const bookings = readBookings();
    if (!bookings) {
        warning.textContent = "تعذّر تحميل الحجوزات. تحقّق من التخزين المحلي ثم أعد تحميل الصفحة.";
        return;
    }

    const times = getTimes(day.date, bookings);
    let breakShown = false;
    let count = 0;
    times.forEach(function(item) {
        if (!breakShown && item.start >= work.breakEnd && work.breakStart < work.breakEnd) {
            const rest = document.createElement("p");
            rest.classList.add("break");
            rest.textContent = "استراحة من " + formatTime(work.breakStart) + " إلى " + formatTime(work.breakEnd);
            slots.appendChild(rest);
            breakShown = true;
        }

        const button = document.createElement("button");
        button.classList.add("slot");
        let state = "متاح";
        if (item.booked) {
            button.disabled = true;
            button.classList.add("booked");
            state = "محجوز";
        } else {
            count++;
        }
        button.innerHTML = `<strong dir="ltr">${item.text}</strong><span>${state}</span>`;
        button.addEventListener("click", function() {
            chooseTime(item, button);
        });
        slots.appendChild(button);
    });

    if (count === 0 && success.hidden) {
        hint.hidden = true;
        warning.textContent = "لا توجد فترات متاحة لهذا اليوم. اختر يومًا آخر.";
    }
}

function chooseTime(item, button) {
    const previous = slots.querySelector(".selected");
    if (previous) {
        previous.classList.remove("selected");
        previous.querySelector("span").textContent = "متاح";
    }
    button.classList.add("selected");
    button.querySelector("span").textContent = "مختار";
    selectedTime = item.text;
    document.getElementById("time").textContent = selectedTime;
    hint.hidden = true;
    success.hidden = true;
    warning.textContent = "";
    form.hidden = false;
    form.scrollIntoView({ block: "nearest" });
}

// التحقق من بيانات الطالب
const fullName = document.getElementById("fullName");
const studentId = document.getElementById("studentId");
const email = document.getElementById("email");
const projectTitle = document.getElementById("projectTitle");

function clearErrors() {
    document.querySelectorAll("small.error").forEach(function(message) {
        message.textContent = "";
    });
}

form.querySelectorAll("input").forEach(function(input) {
    input.addEventListener("input", function() {
        const errorId = input.getAttribute("aria-describedby");
        document.getElementById(errorId).textContent = "";
    });
});

function checkData() {
    clearErrors();
    let valid = true;
    fullName.value = fullName.value.trim().replace(/ +/g, " ");
    email.value = email.value.trim();
    projectTitle.value = projectTitle.value.trim();

    if (fullName.value.length < 3 || fullName.value.length > 100 || !/^[ء-غف-يa-zA-Z ]+$/.test(fullName.value)) {
        document.getElementById("nameError").textContent = "أدخل من 3 إلى 100 حرف عربي أو إنجليزي ومسافات فقط.";
        valid = false;
    }
    if (!/^[0-9]{8}$/.test(studentId.value)) {
        document.getElementById("idError").textContent = "الرقم الجامعي يتكوّن من 8 أرقام دون مسافات.";
        valid = false;
    }
    if (!email.checkValidity() || email.value.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        document.getElementById("emailError").textContent = "أدخل بريدًا إلكترونيًا صحيحًا لا يتجاوز 100 حرف.";
        valid = false;
    }
    if (projectTitle.value.length < 5 || projectTitle.value.length > 100) {
        document.getElementById("titleError").textContent = "أدخل عنوانًا من 5 إلى 100 حرف.";
        valid = false;
    }
    return valid;
}

// قراءة الحجوزات مرة أخرى قبل الحفظ
form.addEventListener("submit", function(event) {
    event.preventDefault();
    warning.textContent = "";
    if (!checkData()) {
        form.scrollIntoView({ block: "nearest" });
        return;
    }

    const bookings = readBookings();
    if (!bookings) {
        warning.textContent = "تعذّر قراءة الحجوزات. لم يُحفظ الموعد.";
        return;
    }

    const times = getTimes(day.date, bookings);
    const time = times.filter(function(item) {
        return item.text === selectedTime;
    })[0];

    if (!time || time.booked) {
        selectedTime = "";
        form.hidden = true;
        hint.hidden = false;
        warning.textContent = "هذا الموعد غير متاح الآن. اختر فترة أخرى.";
        showTimes();
        return;
    }

    bookings.push({
        course: course.code,
        teacher: teacher.name,
        date: day.date,
        start: time.start,
        end: time.end,
        time: selectedTime,
        name: fullName.value,
        studentId: studentId.value,
        email: email.value,
        project: projectTitle.value
    });

    try {
        localStorage.setItem("projectBookings", JSON.stringify(bookings));
    } catch (error) {
        warning.textContent = "لم يُحفظ الحجز. تأكد من توفر مساحة للتخزين في المتصفح.";
        return;
    }

    document.getElementById("summary").textContent = course.name + " مع " + teacher.name + "، " + day.name + " " + day.date;
    document.getElementById("savedTime").textContent = selectedTime;
    form.reset();
    form.hidden = true;
    success.hidden = false;
    selectedTime = "";
    showTimes();
    success.scrollIntoView({ block: "nearest" });
});

showStep(0);
