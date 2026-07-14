const STORAGE_KEY = 'habitful-habits-v1';
const THEME_KEY = 'habitful-theme';
const COLORS = { coral: '#ed7a5e', yellow: '#e6ba4a', mint: '#8ebdad', blue: '#9bbee3', lilac: '#b8a6cf' };

const date = new Date();
const dateKey = (d = date) => d.toISOString().slice(0, 10);
const getWeekKey = d => d.toISOString().slice(0, 10);
const loadHabits = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || [
  { id: 1, name: 'Morning movement', color: 'coral', completed: [], streak: 4, createdAt: '2026-07-10', note: 'Move your body and set a positive tone.', frequency: 'daily' },
  { id: 2, name: 'Read for 20 minutes', color: 'yellow', completed: [], streak: 7, createdAt: '2026-07-08', note: 'A little reading keeps your mind sharp.', frequency: 'daily' },
  { id: 3, name: 'Drink 8 glasses of water', color: 'mint', completed: [], streak: 2, createdAt: '2026-07-11', note: 'Hydration keeps your energy steady.', frequency: 'daily' }
];
let habits = loadHabits();
let sortMode = 'streak';

const list = document.querySelector('#habit-list');
const empty = document.querySelector('#empty-state');
const modal = document.querySelector('#modal-backdrop');

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(habits)); }
function isDone(habit) { return habit.completed.includes(dateKey()); }
function renderHabits() {
  const sortedHabits = [...habits].sort((a, b) => {
    if (sortMode === 'name') return a.name.localeCompare(b.name);
    if (sortMode === 'recent') return new Date(b.createdAt) - new Date(a.createdAt);
    return (b.streak || 0) - (a.streak || 0);
  });

  list.innerHTML = '';
  empty.hidden = sortedHabits.length !== 0;

  sortedHabits.forEach(habit => {
    const done = isDone(habit);
    const item = document.createElement('article');
    item.className = `habit ${done ? 'done' : ''}`;
    item.style.setProperty('--habit-color', COLORS[habit.color]);

    item.innerHTML = `
      <button class="check" aria-label="Mark ${habit.name} as ${done ? 'not done' : 'done'}"><svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg></button>
      <div class="habit-meta">
        <span class="habit-name"></span>
        <span class="habit-note"></span>
      </div>
      <div class="habit-tags">
        <span class="habit-frequency">${habit.frequency === 'daily' ? 'Daily' : habit.frequency === 'weekdays' ? 'Weekdays' : 'Every other day'}</span>
        <span class="streak"><b>✦</b> ${habit.streak || 0} day streak</span>
      </div>
      <button class="delete" aria-label="Delete ${habit.name}">×</button>
    `;

    item.querySelector('.habit-name').textContent = habit.name;
    item.querySelector('.habit-note').textContent = habit.note || '';
    item.querySelector('.check').onclick = () => toggleHabit(habit.id);
    item.querySelector('.delete').onclick = () => { habits = habits.filter(h => h.id !== habit.id); save(); render(); };
    list.appendChild(item);
  });
}
function toggleHabit(id) {
  const habit = habits.find(h => h.id === id); const key = dateKey();
  if (isDone(habit)) { habit.completed = habit.completed.filter(d => d !== key); habit.streak = Math.max(0, (habit.streak || 1) - 1); }
  else { habit.completed.push(key); habit.streak = (habit.streak || 0) + 1; }
  save(); render();
}
function renderProgress() {
  const complete = habits.filter(isDone).length, total = habits.length;
  const percent = total ? Math.round((complete / total) * 100) : 0;
  document.querySelector('#progress-text').textContent = `${complete} of ${total}`;
  document.querySelector('#progress-bar').style.width = `${percent}%`;
  document.querySelector('#progress-message').textContent = total === 0 ? 'Add a habit to begin your day.' : complete === total ? 'Beautiful. You showed up today.' : `${percent}% complete — keep the rhythm going.`;
}
function renderWeek() {
  const start = new Date(date);
  start.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const dayNames = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const strip = document.querySelector('#week-strip');
  strip.innerHTML = '';

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const el = document.createElement('div');
    el.className = `day ${dateKey(d) === dateKey() ? 'today' : ''}`;
    el.innerHTML = `<span class="day-name">${dayNames[i]}</span><span class="day-number">${d.getDate()}</span>`;
    strip.appendChild(el);
  }

  document.querySelector('#week-range').textContent = `${start.toLocaleDateString('en-US',{month:'short',day:'numeric'})} — ${new Date(start.getFullYear(),start.getMonth(),start.getDate()+6).toLocaleDateString('en-US',{month:'short',day:'numeric'})}`;
}

function getCompletionHistory() {
  const history = Array.from({ length: 7 }, (_, offset) => {
    const day = new Date(date);
    day.setDate(date.getDate() - offset);
    const key = dateKey(day);
    const completed = habits.filter(habit => habit.completed.includes(key)).length;
    return { day, completed, total: habits.length };
  }).reverse();
  return history;
}

function renderMomentum() {
  const history = getCompletionHistory();
  const chart = document.querySelector('#momentum-chart');
  chart.innerHTML = '';

  history.forEach(({ day, completed, total }) => {
    const fill = total ? Math.round((completed / total) * 100) : 0;
    const bar = document.createElement('div');
    bar.className = 'momentum-bar';
    bar.style.height = `${Math.max(fill, 8)}px`;
    bar.title = `${day.toLocaleDateString('en-US', { weekday: 'short' })}: ${fill}% complete`;
    chart.appendChild(bar);
  });

  const perfectDays = history.filter(({ completed, total }) => completed === total && total > 0).length;
  const average = history.reduce((sum, { completed, total }) => sum + (total ? completed / total : 0), 0) / history.length;
  document.querySelector('#weekly-average').textContent = `${Math.round(average * 100)}%`;
  document.querySelector('#today-wins').textContent = habits.filter(isDone).length;
  document.querySelector('#perfect-streak').textContent = `${perfectDays}`;
}

function render() {
  renderHabits();
  renderProgress();
  renderMomentum();
}

function openModal() {
  modal.hidden = false;
  document.querySelector('#habit-name').focus();
}

function closeModal() {
  modal.hidden = true;
  document.querySelector('#habit-form').reset();
}

function resetDay() {
  habits = habits.map(habit => ({ ...habit, completed: [] }));
  save();
  render();
}

function updateTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark') document.body.classList.add('dark');
}

function handleSortChange(event) {
  sortMode = event.target.value;
  render();
}

document.querySelector('#today-date').textContent = date.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });
document.querySelector('#open-modal').onclick = openModal;
document.querySelector('#empty-add').onclick = openModal;
document.querySelector('#close-modal').onclick = closeModal;
document.querySelector('#reset-day').onclick = resetDay;
document.querySelector('#sort-select').onchange = handleSortChange;
modal.onclick = e => { if (e.target === modal) closeModal(); };

document.querySelector('#habit-form').onsubmit = e => {
  e.preventDefault();
  const form = new FormData(e.target);
  const name = form.get('name')?.trim();
  if (!name) return;

  habits.push({
    id: Date.now(),
    name,
    color: form.get('color'),
    completed: [],
    streak: 0,
    createdAt: dateKey(),
    note: form.get('note')?.trim(),
    frequency: form.get('frequency') || 'daily'
  });

  save();
  render();
  closeModal();
};

document.querySelector('#theme-toggle').onclick = () => {
  document.body.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, document.body.classList.contains('dark') ? 'dark' : 'light');
};

updateTheme();
renderWeek();
render();
