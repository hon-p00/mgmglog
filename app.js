// ====== 1. Supabase 初期設定 ======
const { createClient } = supabase;
const SUPABASE_URL = 'https://aktyusktrxjqscaaivhq.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFrdHl1c2t0cnhqcXNjYWFpdmhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0NDcyNzMsImV4cCI6MjA4NDAyMzI3M30.bQOyebTFDHOv1Zk56cblSlv1Q4TZFakNcHhV_1jqs-0';
const _supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// 接続テスト用コード
console.log("SupabaseのURL:", SUPABASE_URL);
_supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error("【接続失敗】Supabaseと繋がっていません:", error.message);
    alert("Supabaseとの接続に失敗しています。URLかKeyが間違っている可能性があります。");
  } else {
    console.log("【接続成功！！】Supabaseと正常に通信できています。");
  }
});

// ====== 2. DOM要素の取得 ======
const loginView = document.getElementById("login-view");
const mainView = document.getElementById("main-view");
const loginForm = document.getElementById("login-form");
const userIdInput = document.getElementById("user-id");
const passwordInput = document.getElementById("password");
const logoutBtn = document.getElementById("logout-btn");
const currentUserLabel = document.getElementById("current-user-label");

const monthLabel = document.getElementById("month-label");
const monthTotalLabel = document.getElementById("month-total-label");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");
const calendarBody = document.getElementById("calendar-body");

const selectedDateLabel = document.getElementById("selected-date-label");
const mealList = document.getElementById("meal-list");
const mealForm = document.getElementById("meal-form");
const mealTitleInput = document.getElementById("meal-title");
const mealTypeSelect = document.getElementById("meal-type");
const mealCostInput = document.getElementById("meal-cost");
const mealNoteInput = document.getElementById("meal-note");
const mealPhotoInput = document.getElementById("meal-photo");

// 変数
let currentUser = null;
let currentYearMonth = getYearMonthKey(new Date());
let selectedDate = null;

// ====== 3. ユーティリティ ======
function getYearMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function parseYearMonth(key) {
  const [y, m] = key.split("-").map(Number);
  return { year: y, month: m };
}

// ====== 4. 認証（ログイン・ログアウト） ======
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = userIdInput.value.trim();
  const password = passwordInput.value.trim();

  // ログインを試みる
  let { data, error } = await _supabase.auth.signInWithPassword({ email, password });

  // ログイン失敗（ユーザーがいない等）なら自動で新規登録
  if (error) {
    const signUp = await _supabase.auth.signUp({ email, password });
    if (signUp.error) {
      alert("認証エラー: " + signUp.error.message);
      return;
    }
    data = signUp.data;
    alert("新しいユーザーとして登録し、ログインしました！");
  }

  currentUser = data.user;
  showMainView();
});

logoutBtn.addEventListener("click", async () => {
  await _supabase.auth.signOut();
  showLoginView();
});

function showMainView() {
  loginView.classList.remove("active");
  mainView.classList.add("active");
  currentUserLabel.textContent = `ユーザー: ${currentUser.email}`;
  renderCalendar();
  renderDetail();
}

function showLoginView() {
  loginView.classList.add("active");
  mainView.classList.remove("active");
  currentUser = null;
}

// ====== 5. カレンダー描画（データベースから取得） ======
async function renderCalendar() {
  if (!currentUser) return;
  const { year, month } = parseYearMonth(currentYearMonth);
  monthLabel.textContent = `${year}年 ${month}月`;

  // Supabaseからデータを取得
  const { data: meals, error } = await _supabase
    .from('meals')
    .select('*')
    .eq('user_id', currentUser.id);

  if (error) {
    console.error("データ取得失敗:", error);
    return;
  }

  calendarBody.innerHTML = "";
  let monthTotal = 0;
  const firstDate = new Date(year, month - 1, 1);
  const firstDay = firstDate.getDay();
  const lastDate = new Date(year, month, 0).getDate();
  const totalCells = Math.ceil((firstDay + lastDate) / 7) * 7;

  for (let cellIndex = 0; cellIndex < totalCells; cellIndex++) {
    const cell = document.createElement("div");
    cell.className = "day-cell";
    const dateOffset = cellIndex - firstDay + 1;

    if (dateOffset < 1 || dateOffset > lastDate) {
      cell.classList.add("empty");
      calendarBody.appendChild(cell);
      continue;
    }

    const d = new Date(year, month - 1, dateOffset);
    const dateKey = getDateKey(d);
    const dayMeals = meals.filter(m => m.date === dateKey);

    // アイコン表示
    const iconContainer = document.createElement("div");
    iconContainer.className = "meal-icons";
    const periods = dayMeals.map(m => m.period);
    if (periods.includes("朝食")) iconContainer.innerHTML += "☀️";
    if (periods.includes("昼食")) iconContainer.innerHTML += "🍱";
    if (periods.includes("夕食")) iconContainer.innerHTML += "🌙";
    if (periods.includes("間食")) iconContainer.innerHTML += "🍰";

    // 背景写真（お気に入りが選ばれている場合）
    const iconMeal = dayMeals.find(m => m.is_icon && m.photo_url);
    if (iconMeal) {
      cell.style.backgroundImage = `url(${iconMeal.photo_url})`;
      cell.classList.add("has-bg");
    }

    const dayTotal = dayMeals.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);
    const amountEl = document.createElement("div");
    amountEl.className = "amount";
    if (dayTotal > 0) {
      cell.classList.add("has-meal");
      amountEl.textContent = `¥${dayTotal.toLocaleString()}`;
      monthTotal += dayTotal;
    }

    const dateNumberEl = document.createElement("div");
    dateNumberEl.className = "date-number";
    dateNumberEl.textContent = dateOffset;

    if (dateKey === getDateKey(new Date())) cell.style.border = "1px solid #4c6fff";
    if (selectedDate === dateKey) cell.classList.add("selected");

    cell.appendChild(dateNumberEl);
    cell.appendChild(iconContainer);
    cell.appendChild(amountEl);
    cell.addEventListener("click", () => {
      selectedDate = dateKey;
      renderCalendar();
      renderDetail();
    });
    calendarBody.appendChild(cell);
  }
  monthTotalLabel.textContent = `${year}年${month}月の合計金額: ¥${monthTotal.toLocaleString()}`;
}

// ====== 6. 詳細表示（お気に入り設定・削除機能） ======
async function renderDetail() {
  if (!selectedDate) {
    selectedDateLabel.textContent = "日付を選択してください";
    mealList.innerHTML = "";
    mealForm.classList.add("disabled");
    return;
  }

  const { data: meals } = await _supabase
    .from('meals')
    .select('*')
    .eq('user_id', currentUser.id)
    .eq('date', selectedDate);

  selectedDateLabel.textContent = `${selectedDate} のごはん`;
  mealList.innerHTML = "";

  if (!meals || meals.length === 0) {
    mealList.innerHTML = "<li>記録がありません</li>";
  } else {
    meals.forEach((m) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <div class="meal-header">
          <div class="meal-main">
            ${m.photo_url ? `<img src="${m.photo_url}" class="meal-photo-thumb">` : ''}
            <div>${m.period}：${m.title} (${m.type}) - ¥${Number(m.cost).toLocaleString()}</div>
          </div>
          <button class="delete-btn">削除</button>
        </div>
        ${m.note ? `<div class="meta">${m.note}</div>` : ''}
        ${m.photo_url ? `<button class="set-icon-btn ${m.is_icon ? 'active' : ''}">${m.is_icon ? '★ 背景に設定中' : 'カレンダー背景にする'}</button>` : ''}
      `;

      // 削除ボタン
      li.querySelector(".delete-btn").addEventListener("click", async () => {
        await _supabase.from('meals').delete().eq('id', m.id);
        renderCalendar();
        renderDetail();
      });

      // 背景設定ボタン
      const setIconBtn = li.querySelector(".set-icon-btn");
      if (setIconBtn) {
        setIconBtn.addEventListener("click", async () => {
          // 他のデータを一旦 false にして、これだけ true にする
          await _supabase.from('meals').update({ is_icon: false }).eq('user_id', currentUser.id).eq('date', selectedDate);
          await _supabase.from('meals').update({ is_icon: true }).eq('id', m.id);
          renderCalendar();
          renderDetail();
        });
      }
      mealList.appendChild(li);
    });
  }
  mealForm.classList.remove("disabled");
}

// ====== 7. データの保存 ======
mealForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !selectedDate) return;

  const file = mealPhotoInput.files[0];
  let photoUrl = null;

  if (file) {
    // ファイル名を「数字.拡張子」にする（エラー回避のため一番シンプルに）
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;

    // ★バケット名 'food-photos' が小文字であることを確認！
    const { data, error } = await _supabase.storage
      .from('food-photos') 
      .upload(fileName, file);

    if (!error) {
      const { data: urlData } = _supabase.storage
        .from('food-photos')
        .getPublicUrl(fileName);
      photoUrl = urlData.publicUrl;
    } else {
      // エラーが出た場合、内容を画面に表示してくれます
      alert("ストレージエラー: " + error.message); 
      console.error("Storage Error:", error);
      return; // エラーならここで止める
    }
  }

  // データベースへの保存
  const { error: dbError } = await _supabase.from('meals').insert([{
    user_id: currentUser.id,
    date: selectedDate,
    title: mealTitleInput.value,
    period: document.getElementById("meal-period").value,
    type: mealTypeSelect.value,
    cost: Number(mealCostInput.value || 0),
    note: mealNoteInput.value,
    photo_url: photoUrl
  }]);

  if (dbError) {
    alert("保存失敗: " + dbError.message);
  } else {
    alert("保存しました！"); // 成功したら教える
    mealForm.reset();
    renderCalendar();
    renderDetail();
  }
});

// ====== 8. 月切り替え ======
prevMonthBtn.addEventListener("click", () => {
  const { year, month } = parseYearMonth(currentYearMonth);
  currentYearMonth = getYearMonthKey(new Date(year, month - 2, 1));
  renderCalendar();
  renderDetail();
});
nextMonthBtn.addEventListener("click", () => {
  const { year, month } = parseYearMonth(currentYearMonth);
  currentYearMonth = getYearMonthKey(new Date(year, month, 1));
  renderCalendar();
  renderDetail();
});

// 初期化
window.addEventListener("DOMContentLoaded", async () => {
  const { data } = await _supabase.auth.getSession();
  if (data.session) {
    currentUser = data.session.user;
    showMainView();
  } else {
    showLoginView();
  }
});