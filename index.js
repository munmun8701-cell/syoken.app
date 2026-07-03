// ====== アプリケーションの状態管理 ======
let episodes = [];
const LOCAL_STORAGE_KEY = 'school_episodes_data_v4'; 
const SUBJECT_DATA_KEY = 'school_subjects_data';

// 教科と単元の初期データ
let subjectUnitData = {
  "国語": ["ローマ字", "物語文", "説明文"],
  "算数": ["かけ算", "わり算", "大きな数", "あまりのあるわり算"],
  "理科": ["昆虫と植物", "太陽と影"],
  "社会": ["わたしたちのまち", "地図記号", "店ではたらく人"],
  "生活": ["町たんけん", "生き物"],
  "図画工作": ["絵画", "工作"],
  "音楽": ["歌唱", "器楽"],
  "体育": ["器械運動", "走・跳の運動"],
  "道徳": ["共通"],
  "総合的な学習": ["共通"],
  "学級活動": ["係活動", "話し合い", "レクリエーション"],
  "その他": ["共通", "休み時間", "給食", "登下校"]
};

// ====== DOM要素の取得 ======
const editIdInput = document.getElementById('edit-id');
const nameInput = document.getElementById('student-name');
const subjectSelect = document.getElementById('subject');
const unitSelect = document.getElementById('unit');
const newUnitInput = document.getElementById('new-unit-name');
const addUnitBtn = document.getElementById('add-unit-btn');
const tagInput = document.getElementById('tag');
const dateInput = document.getElementById('date');
const contentInput = document.getElementById('content');
const guidanceInput = document.getElementById('is-guidance'); 
const charCount = document.getElementById('char-count');
const saveBtn = document.getElementById('save-btn');
const clearBtn = document.getElementById('clear-btn');
const tableBody = document.getElementById('table-body');
const toastEl = document.getElementById('toast');

const searchName = document.getElementById('search-name');
const searchSubject = document.getElementById('search-subject');
const searchTag = document.getElementById('search-tag');
const searchKeyword = document.getElementById('search-keyword');
const searchGuidanceOnly = document.getElementById('search-guidance-only'); 

// CSV読込用
const importCsvInput = document.getElementById('import-csv');

// ====== 初期化 ======
document.addEventListener('DOMContentLoaded', () => {
  dateInput.value = new Date().toISOString().split('T')[0];
  loadData();
  initSubjectData();
  renderTable();
  setupEventListeners();
});

function initSubjectData() {
  const savedSubjects = localStorage.getItem(SUBJECT_DATA_KEY);
  if (savedSubjects) {
    try {
      subjectUnitData = JSON.parse(savedSubjects);
    } catch (e) {
      console.error("教科データの読み込みに失敗しました");
    }
  }
  updateSubjectDropdowns();
}

function updateSubjectDropdowns() {
  const currentSubject = subjectSelect.value;
  subjectSelect.innerHTML = '';
  searchSubject.innerHTML = '<option value="">すべての教科</option>';
  
  Object.keys(subjectUnitData).forEach(subject => {
    subjectSelect.add(new Option(subject, subject));
    searchSubject.add(new Option(subject, subject));
  });

  if (currentSubject && subjectUnitData[currentSubject]) {
    subjectSelect.value = currentSubject;
  } else {
    subjectSelect.value = "国語";
  }
  updateUnitDropdown();
}

function updateUnitDropdown(selectedUnit = '') {
  const subject = subjectSelect.value;
  unitSelect.innerHTML = '';
  
  if (subject && subjectUnitData[subject]) {
    subjectUnitData[subject].forEach(unit => {
      unitSelect.add(new Option(unit, unit));
    });
  }
  
  if (selectedUnit) {
    unitSelect.value = selectedUnit;
  }
}

// ====== イベントリスナーの設定 ======
function setupEventListeners() {
  contentInput.addEventListener('input', () => {
    charCount.textContent = `文字数: ${contentInput.value.length} 文字`;
  });

  document.querySelectorAll('.phrase-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const phrase = e.target.getAttribute('data-text');
      const start = contentInput.selectionStart;
      const end = contentInput.selectionEnd;
      const text = contentInput.value;
      contentInput.value = text.slice(0, start) + phrase + text.slice(end);
      contentInput.focus();
      contentInput.selectionStart = contentInput.selectionEnd = start + phrase.length;
      contentInput.dispatchEvent(new Event('input'));
    });
  });

  subjectSelect.addEventListener('change', () => updateUnitDropdown());

  addUnitBtn.addEventListener('click', () => {
    const newUnit = newUnitInput.value.trim();
    const currentSubject = subjectSelect.value;
    
    if (!newUnit) {
      alert("追加する単元名を入力してください。");
      return;
    }
    if (!subjectUnitData[currentSubject].includes(newUnit)) {
      subjectUnitData[currentSubject].push(newUnit);
      localStorage.setItem(SUBJECT_DATA_KEY, JSON.stringify(subjectUnitData));
      updateUnitDropdown(newUnit);
      newUnitInput.value = '';
      showToast(`「${newUnit}」を追加しました`);
    } else {
      alert("その単元は既に存在します。");
    }
  });

  saveBtn.addEventListener('click', () => {
    if (!nameInput.value.trim() || !contentInput.value.trim()) {
      alert("「児童名」と「エピソード本文」は必須入力です。");
      return;
    }
    saveEpisode();
  });

  clearBtn.addEventListener('click', () => {
    resetForm(true);
  });

  searchName.addEventListener('input', renderTable);
  searchSubject.addEventListener('change', renderTable);
  searchTag.addEventListener('change', renderTable);
  searchKeyword.addEventListener('input', renderTable);
  searchGuidanceOnly.addEventListener('change', renderTable);

  document.getElementById('export-btn').addEventListener('click', exportCSV);
  
  // CSV読み込み処理
  importCsvInput.addEventListener('change', handleImportCSV);
}

// ====== データ操作 ======
function loadData() {
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (saved) {
    try {
      episodes = JSON.parse(saved);
    } catch (e) {
      episodes = [];
    }
  }
}

function saveData() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(episodes));
    return true;
  } catch (e) {
    alert("保存に失敗しました。");
    return false;
  }
}

function saveEpisode() {
  const id = editIdInput.value;
  const newEpisode = {
    id: id ? id : Date.now().toString() + Math.random().toString(36).substr(2, 5),
    name: nameInput.value.trim(),
    subject: subjectSelect.value,
    unit: unitSelect.value,
    tag: tagInput.value,
    isGuidance: guidanceInput.checked,
    date: dateInput.value,
    content: contentInput.value.trim(),
    createdAt: new Date().toISOString()
  };

  if (id) {
    const index = episodes.findIndex(e => e.id === id);
    if (index > -1) episodes[index] = newEpisode;
  } else {
    episodes.push(newEpisode);
  }

  if(saveData()) {
    showToast(id ? "データを更新しました" : "記録を保存しました");
    resetForm(false);
    renderTable();
  }
}

function deleteEpisode(id) {
  if (confirm('本当にこのエピソードを削除しますか？')) {
    episodes = episodes.filter(e => e.id !== id);
    saveData();
    renderTable();
    showToast("削除しました");
    if (editIdInput.value === id) resetForm(true);
  }
}

function editEpisode(id) {
  const ep = episodes.find(e => e.id === id);
  if (!ep) return;

  editIdInput.value = ep.id;
  nameInput.value = ep.name;
  subjectSelect.value = ep.subject || "国語";
  updateUnitDropdown(ep.unit);
  tagInput.value = ep.tag;
  guidanceInput.checked = ep.isGuidance || false; 
  dateInput.value = ep.date;
  contentInput.value = ep.content;
  
  saveBtn.textContent = '🔄 更新する';
  contentInput.dispatchEvent(new Event('input'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm(isFullClear = true) {
  editIdInput.value = '';
  nameInput.value = '';
  contentInput.value = '';
  newUnitInput.value = '';
  guidanceInput.checked = false; 
  
  if (isFullClear) {
    dateInput.value = new Date().toISOString().split('T')[0];
    tagInput.value = '主体性';
  }
  
  saveBtn.textContent = '💾 保存する';
  contentInput.dispatchEvent(new Event('input'));
  nameInput.focus();
}

// ====== 描画 ======
function renderTable() {
  const filterName = searchName.value.toLowerCase();
  const filterSubject = searchSubject.value;
  const filterTag = searchTag.value;
  const filterKeyword = searchKeyword.value.toLowerCase();
  const filterGuidanceOnly = searchGuidanceOnly.checked;

  tableBody.innerHTML = '';

  const sortedEpisodes = [...episodes].sort((a, b) => b.date.localeCompare(a.date));

  sortedEpisodes.forEach(ep => {
    const subject = ep.subject || "-";
    const unit = ep.unit || "-";
    const isGuidance = ep.isGuidance || false;

    if (filterName && !ep.name.toLowerCase().includes(filterName)) return;
    if (filterSubject && subject !== filterSubject) return;
    if (filterTag && ep.tag !== filterTag) return;
    if (filterKeyword && !ep.content.toLowerCase().includes(filterKeyword)) return;
    if (filterGuidanceOnly && !isGuidance) return; 

    const summary = ep.content.length > 25 ? ep.content.substring(0, 25) + '...' : ep.content;
    const guidanceBadge = isGuidance ? '<span class="badge-guidance">⚠️ 要配慮</span><br>' : '';
    const rowClass = isGuidance ? 'class="row-guidance"' : '';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td ${rowClass}>${ep.date}</td>
      <td ${rowClass}><strong>${ep.name}</strong></td>
      <td ${rowClass}>
        ${guidanceBadge}
        <span class="badge-subject">${subject} : ${unit}</span><br>
        <span class="badge-tag">${ep.tag}</span>
      </td>
      <td ${rowClass} title="${ep.content}">${summary}</td>
      <td ${rowClass} class="action-links">
        <button class="edit-link" onclick="editEpisode('${ep.id}')">編集</button>
        <button class="delete-link" onclick="deleteEpisode('${ep.id}')">削除</button>
      </td>
    `;
    tableBody.appendChild(tr);
  });
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 3000);
}

// ====== CSVエクスポート ======
function exportCSV() {
  if (episodes.length === 0) {
    alert("出力するデータがありません。");
    return;
  }
  let csvContent = '\uFEFF'; // BOM(Excel文字化け防止)
  csvContent += "記録日,児童名,要配慮フラグ,教科,単元,評価観点・タグ,エピソード本文\n";

  const sorted = [...episodes].sort((a, b) => a.date.localeCompare(b.date));

  sorted.forEach(ep => {
    let content = ep.content.replace(/"/g, '""'); 
    const subject = ep.subject || "";
    const unit = ep.unit || "";
    const guidanceFlag = ep.isGuidance ? "要配慮" : "";
    csvContent += `${ep.date},"${ep.name}","${guidanceFlag}","${subject}","${unit}","${ep.tag}","${content}"\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const todayStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
  link.setAttribute("href", url);
  link.setAttribute("download", `エピソードバックアップ_${todayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast("CSVを出力しました");
}

// ====== CSVインポート（読込） ======
function handleImportCSV(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!confirm("選択したCSVファイルからデータを読み込みますか？\n（現在のデータに「追加」されます）")) {
    event.target.value = ''; // リセット
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const text = e.target.result;
    parseCSVAndMerge(text);
    event.target.value = ''; // 次回も同じファイルを読み込めるようにリセット
  };
  reader.readAsText(file);
}

function parseCSVAndMerge(csvText) {
  // BOMの除去
  if (csvText.charCodeAt(0) === 0xFEFF) {
    csvText = csvText.substring(1);
  }

  const lines = [];
  let currentLine = [];
  let currentCell = "";
  let insideQuotes = false;

  // カンマや改行を含むCSVの解析処理
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (insideQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++; 
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        insideQuotes = true;
      } else if (char === ',') {
        currentLine.push(currentCell);
        currentCell = "";
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && nextChar === '\n') i++; 
        currentLine.push(currentCell);
        lines.push(currentLine);
        currentLine = [];
        currentCell = "";
      } else {
        currentCell += char;
      }
    }
  }
  if (currentCell || currentLine.length > 0) {
    currentLine.push(currentCell);
    lines.push(currentLine);
  }

  let importCount = 0;
  
  // 1行目はヘッダーなのでスキップして2行目から処理
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    if (row.length < 7) continue; // 行のデータが不足している場合はスキップ

    // 出力時の並び: 記録日,児童名,要配慮フラグ,教科,単元,評価観点・タグ,エピソード本文
    const newEpisode = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5) + i, // 重複しないIDを生成
      date: row[0],
      name: row[1],
      isGuidance: row[2] === "要配慮",
      subject: row[3],
      unit: row[4],
      tag: row[5],
      content: row[6],
      createdAt: new Date().toISOString()
    };
    
    episodes.push(newEpisode);
    importCount++;
  }

  if (importCount > 0) {
    saveData();
    renderTable();
    showToast(`${importCount}件のデータを読み込みました`);
  } else {
    alert("読み込めるデータが見つかりませんでした。\nフォーマットが正しいか確認してください。");
  }
}