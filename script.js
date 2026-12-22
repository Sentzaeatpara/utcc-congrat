const params = new URLSearchParams(window.location.search);
const currentId = params.get('id');

const directoryView = document.getElementById('directory-view');
const quizView = document.getElementById('quiz-view');
const cardView = document.getElementById('card-view');
const toastEl = document.getElementById('toast');

let toastTimer;

function showToast(msg, type = 'default') {
  toastEl.textContent = msg;
  toastEl.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2600);
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#f5b700', '#4aa3df', '#1d63b8', '#ff6b6b', '#ffffff'];
  const pieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * -canvas.height,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    color: colors[Math.floor(Math.random() * colors.length)],
    vy: 3 + Math.random() * 5,
    vx: -2 + Math.random() * 4,
    rot: Math.random() * 360
  }));

  let frame = 0;
  function update() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.y += p.vy;
      p.x += p.vx;
      p.rot += 5;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 160) {
      requestAnimationFrame(update);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  update();
}

function renderDirectory() {
  directoryView.classList.remove('hidden');
  const g807 = document.getElementById('group-807');
  const gGrad = document.getElementById('group-grad');

  MEMBERS.forEach(m => {
    const el = document.createElement('div');
    el.className = 'member-item';
    const url = `${window.location.origin}${window.location.pathname}?id=${m.id}`;
    el.innerHTML = `
      <strong>${m.name}</strong>
      <div class="member-actions">
        <a href="?id=${m.id}">เปิดการ์ด</a>
        <button type="button" data-url="${url}">คัดลอก QR</button>
      </div>
    `;
    el.querySelector('button').addEventListener('click', () => {
      navigator.clipboard.writeText(url);
      showToast(`คัดลอกลิงก์ของ ${m.name} แล้ว!`, 'success');
    });
    if (m.groupType === '807') g807.appendChild(el);
    else gGrad.appendChild(el);
  });
}

function renderQuiz(member) {
  quizView.classList.remove('hidden');
  document.getElementById('quiz-group-badge').textContent = member.group;
  document.getElementById('quiz-title').textContent = `ถึงคิวของ "${member.name}"`;
  document.getElementById('quiz-question').textContent = member.question;

  const optionsWrap = document.getElementById('quiz-options');
  const inputWrap = document.getElementById('quiz-input-wrap');
  const quizBox = document.getElementById('quiz-box');

  if (member.isCustomInput) {
    optionsWrap.classList.add('hidden');
    inputWrap.classList.remove('hidden');
    document.getElementById('nat-submit-btn').addEventListener('click', () => {
      const val = document.getElementById('nat-input').value.trim();
      if (!val) {
        showToast('พิมพ์คำด่าก่อนดิวะนัท 555', 'error');
        return;
      }
      localStorage.setItem('nat_insult_to_art', val);
      showToast('ส่งคำด่าไปแปะบนการ์ดอาทเรียบร้อย! 😂', 'success');
      openCard(member);
    });
    return;
  }

  shuffle(member.options).forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt.text;
    btn.addEventListener('click', () => {
      if (opt.correct) {
        showToast(opt.successMsg || 'เก่งมากเพื่อน! ปลดล็อกการ์ดแล้ว 🎉', 'success');
        openCard(member);
      } else {
        quizBox.classList.remove('shake');
        void quizBox.offsetWidth;
        quizBox.classList.add('shake');
        showToast(member.wrongMsg || 'ตอบผิด! เอาใหม่ๆ', 'error');
      }
    });
    optionsWrap.appendChild(btn);
  });
}

function openCard(member) {
  quizView.classList.add('hidden');
  cardView.classList.remove('hidden');
  launchConfetti();

  const imgEl = document.getElementById('card-image');
  const fallbackEl = document.getElementById('image-fallback');
  const downloadBtn = document.getElementById('download-btn');

  imgEl.src = member.image;
  downloadBtn.href = member.image;
  document.getElementById('fallback-name').textContent = member.name;
  document.getElementById('fallback-path').textContent = member.image;

  imgEl.onerror = () => {
    imgEl.classList.add('hidden');
    fallbackEl.classList.remove('hidden');
  };

  document.getElementById('card-group').textContent = member.group;
  document.getElementById('card-name').textContent = member.name;
  document.getElementById('card-message').textContent = member.message;

  if (member.id === 'art') {
    const insult = localStorage.getItem('nat_insult_to_art');
    if (insult) {
      document.getElementById('nat-sticker').classList.remove('hidden');
      document.getElementById('nat-sticker-text').textContent = `"${insult}"`;
    }
  }

  const flipCard = document.getElementById('flip-card');
  const toggleFlip = () => flipCard.classList.toggle('is-flipped');

  document.getElementById('flip-scene').addEventListener('click', toggleFlip);
  document.getElementById('toggle-flip-btn').addEventListener('click', toggleFlip);
  document.getElementById('back-btn').addEventListener('click', () => {
    window.location.href = window.location.pathname;
  });
}

// เริ่มทำงาน
const selectedMember = MEMBERS.find(m => m.id === currentId);
if (selectedMember) {
  renderQuiz(selectedMember);
} else {
  renderDirectory();
}