class FoodExpiryManager {
    constructor() {
        this.foods = JSON.parse(localStorage.getItem('foods')) || this.getDefaultFoods();
        this.references = JSON.parse(localStorage.getItem('references')) || this.getDefaultReferences();
        
        // 初期データがない場合は保存
        if (!localStorage.getItem('references')) {
            this.saveReferencesToStorage();
        }
        if (!localStorage.getItem('foods')) {
            this.saveToStorage();
        }
        
        this.initializeElements();
        this.bindEvents();
        this.renderReferences(); // 先に目安表をレンダリング
        this.updateFoodNameOptions(); // その後でプルダウンを更新
        this.render();
        this.updateExpiryStatus();
        this.updateCurrentDate();
        setInterval(() => this.updateCurrentDate(), 60000);
        setInterval(() => this.updateExpiryStatus(), 86400000);
    }

    initializeElements() {
        this.foodNameSelect = document.getElementById('foodName');
        this.storageLocationSelect = document.getElementById('storageLocation');
        this.storagePeriodInput = document.getElementById('storagePeriod');
        this.storagePeriodHintInput = document.getElementById('storagePeriodHint');
        this.addedDateInput = document.getElementById('addedDate');
        this.expiryDateInput = document.getElementById('expiryDate');
        this.addBtn = document.getElementById('addBtn');
        this.foodItemsContainer = document.getElementById('foodItems');
        this.dateBadgeDayElement = document.getElementById('dateBadgeDay');
        this.dateBadgeWeekdayElement = document.getElementById('dateBadgeWeekday');
        
        // 目安表の要素
        this.referenceNameInput = document.getElementById('referenceName');
        this.referencePeriodInput = document.getElementById('referencePeriod');
        this.referenceLocationInput = document.getElementById('referenceLocation');
        this.addReferenceBtn = document.getElementById('addReferenceBtn');
        this.referenceItemsContainer = document.getElementById('referenceItems');
    }

    bindEvents() {
        this.addBtn.addEventListener('click', () => this.addFood());
        this.addReferenceBtn.addEventListener('click', () => this.addReference());
        
        [this.foodNameSelect, this.addedDateInput, this.storageLocationSelect, this.expiryDateInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.addFood();
                }
            });
        });

        this.addedDateInput.addEventListener('change', () => this.calculateExpiryDate());
        [this.referenceNameInput, this.referencePeriodInput, this.referenceLocationInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.addReference();
                }
            });
        });

        this.foodNameSelect.addEventListener('change', () => this.onFoodSelected());
    }

    calculateExpiryDate() {
        const storagePeriod = parseInt(this.storagePeriodInput.value);
        if (storagePeriod > 0) {
            const baseDate = this.addedDateInput.value ? new Date(this.addedDateInput.value) : new Date();
            const expiryDate = new Date(baseDate.getTime() + (storagePeriod * 24 * 60 * 60 * 1000));
            this.expiryDateInput.value = expiryDate.toISOString().split('T')[0];
        }
    }

    updateCurrentDate() {
        if (!this.dateBadgeDayElement || !this.dateBadgeWeekdayElement) {
            return;
        }

        const today = new Date();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const date = String(today.getDate()).padStart(2, '0');
        const weekdays = ['日', '月', '火', '水', '木', '金', '土'];

        this.dateBadgeDayElement.textContent = `${month}/${date}`;
        this.dateBadgeWeekdayElement.textContent = weekdays[today.getDay()];
    }

    addFood() {
        const foodName = this.foodNameSelect.value;
        const addedDate = this.addedDateInput.value;
        const storageLocation = this.storageLocationSelect.value;
        const storagePeriod = this.storagePeriodInput.value;
        const expiryDate = this.expiryDateInput.value;

        if (!foodName || !addedDate || !storageLocation || !storagePeriod || !expiryDate) {
            alert('すべての項目を入力してください');
            return;
        }

        const food = {
            id: Date.now().toString(),
            name: foodName,
            location: storageLocation,
            period: parseInt(storagePeriod),
            expiryDate: expiryDate,
            addedDate: addedDate
        };

        this.foods.push(food);
        this.saveToStorage();
        this.clearInputs();
        this.render();
    }

    deleteFood(id) {
        if (confirm('この食材を削除しますか？')) {
            this.foods = this.foods.filter(food => food.id !== id);
            this.saveToStorage();
            this.render();
        }
    }

    clearInputs() {
        this.foodNameSelect.value = '';
        this.addedDateInput.value = '';
        this.storageLocationSelect.value = '';
        this.storagePeriodInput.value = '';
        this.storagePeriodHintInput.value = '';
        this.expiryDateInput.value = '';
    }

    saveToStorage() {
        localStorage.setItem('foods', JSON.stringify(this.foods));
    }

    calculateRemainingDays(expiryDate) {
        const today = new Date();
        const expiry = new Date(expiryDate);
        const diffTime = expiry - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    }

    getRemainingDaysClass(days) {
        if (days < 0) return 'expired';
        if (days <= 3) return 'warning';
        return 'safe';
    }

    getRemainingDaysText(days) {
        if (days < 0) return `期限切れ${Math.abs(days)}日`;
        if (days === 0) return '今日まで';
        if (days === 1) return '明日まで';
        return `あと${days}日`;
    }

    updateExpiryStatus() {
        this.render();
    }

    render() {
        if (this.foods.length === 0) {
            this.foodItemsContainer.innerHTML = '<div class="empty-state">まだ食材が登録されていません</div>';
            return;
        }

        const sortedFoods = [...this.foods].sort((a, b) => {
            const daysA = this.calculateRemainingDays(a.expiryDate);
            const daysB = this.calculateRemainingDays(b.expiryDate);
            return daysA - daysB;
        });

        this.foodItemsContainer.innerHTML = sortedFoods.map(food => {
            const remainingDays = this.calculateRemainingDays(food.expiryDate);
            const statusClass = this.getRemainingDaysClass(remainingDays);
            const statusText = this.getRemainingDaysText(remainingDays);

            return `
                <div class="food-item">
                    <span>${food.name}</span>
                    <span>${food.location}</span>
                    <span>${food.period}日</span>
                    <span>${food.expiryDate}</span>
                    <span class="days-remaining ${statusClass}">${statusText}</span>
                    <button class="delete-btn" onclick="foodManager.deleteFood('${food.id}')">削除</button>
                </div>
            `;
        }).join('');
    }

    getDefaultReferences() {
        return [
            { id: '1', name: 'にんじん', period: '1～2週間', location: '冷蔵庫（野菜室）' },
            { id: '2', name: 'きゅうり', period: '4～5日', location: '冷蔵庫（野菜室）' },
            { id: '3', name: 'トマト', period: '3～5日', location: '常温（追熟後は冷蔵）' },
            { id: '4', name: 'キャベツ', period: '1～2週間', location: '冷蔵庫（野菜室）' },
            { id: '5', name: 'レタス', period: '5～7日', location: '冷蔵庫（野菜室）' },
            { id: '6', name: 'ピーマン', period: '7～10日', location: '冷蔵庫（野菜室）' },
            { id: '7', name: '大根', period: '1～2週間', location: '冷蔵庫（野菜室）' },
            { id: '8', name: 'ほうれん草', period: '3～5日', location: '冷蔵庫（野菜室）' },
            { id: '9', name: '玉ねぎ', period: '2～3週間', location: '冷暗所（風通し良く）' },
            { id: '10', name: 'じゃがいも', period: '2～3週間', location: '冷暗所（風通し良く）' },
            { id: '11', name: 'ブロッコリー', period: '5～7日', location: '冷蔵庫（野菜室）' },
            { id: '12', name: 'ナス', period: '4～5日', location: '冷蔵庫（野菜室）' }
        ];
    }

    getDefaultFoods() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        const nextMonth = new Date(today);
        nextMonth.setDate(nextMonth.getDate() + 30);

        return [
            {
                id: '1',
                name: 'にんじん',
                location: '野菜室',
                period: 14,
                expiryDate: nextWeek.toISOString().split('T')[0],
                addedDate: today.toISOString().split('T')[0]
            },
            {
                id: '2',
                name: 'きゅうり',
                location: '野菜室',
                period: 5,
                expiryDate: tomorrow.toISOString().split('T')[0],
                addedDate: today.toISOString().split('T')[0]
            },
            {
                id: '3',
                name: 'トマト',
                location: '常温',
                period: 5,
                expiryDate: nextMonth.toISOString().split('T')[0],
                addedDate: today.toISOString().split('T')[0]
            }
        ];
    }

    addReference() {
        const name = this.referenceNameInput.value.trim();
        const location = this.referenceLocationInput.value.trim();
        const period = this.referencePeriodInput.value.trim();

        if (!name || !location || !period) {
            alert('すべての項目を入力してください');
            return;
        }

        const reference = {
            id: Date.now().toString(),
            name: name,
            period: period,
            location: location
        };

        this.references.push(reference);
        this.saveReferencesToStorage();
        this.clearReferenceInputs();
        this.renderReferences();
    }

    deleteReference(id) {
        if (confirm('この食材の目安を削除しますか？')) {
            this.references = this.references.filter(ref => ref.id !== id);
            this.saveReferencesToStorage();
            this.renderReferences();
        }
    }

    clearReferenceInputs() {
        this.referenceNameInput.value = '';
        this.referenceLocationInput.value = '';
        this.referencePeriodInput.value = '';
    }

    saveReferencesToStorage() {
        localStorage.setItem('references', JSON.stringify(this.references));
    }

    renderReferences() {
        this.referenceItemsContainer.innerHTML = this.references.map(ref => {
            return `
                <div class="reference-item">
                    <span>${ref.name}</span>
                    <span>${ref.location}</span>
                    <span>${ref.period}</span>
                    <button class="delete-reference-btn" onclick="foodManager.deleteReference('${ref.id}')">削除</button>
                </div>
            `;
        }).join('');
        
        // 食材名プルダウンを更新
        this.updateFoodNameOptions();
    }

    updateFoodNameOptions() {
        const currentValue = this.foodNameSelect.value;
        this.foodNameSelect.innerHTML = '<option value="">食材を選択</option>';
        
        this.references.forEach(ref => {
            const option = document.createElement('option');
            option.value = ref.name;
            option.textContent = ref.name;
            this.foodNameSelect.appendChild(option);
        });
        
        // 現在の選択値を維持
        if (currentValue) {
            this.foodNameSelect.value = currentValue;
        }
    }

    onFoodSelected() {
        const selectedFood = this.foodNameSelect.value;
        if (!selectedFood) {
            this.storageLocationSelect.value = '';
            this.storagePeriodInput.value = '';
            this.storagePeriodHintInput.value = '';
            this.expiryDateInput.value = '';
            return;
        }

        const reference = this.references.find(ref => ref.name === selectedFood);
        if (reference) {
            // 保存場所を設定（目安表の値をセレクトボックスの値にマッピング）
            const locationMapping = {
                '冷蔵庫（野菜室）': '野菜室',
                '冷蔵庫': '冷蔵庫',
                '冷凍庫': '冷凍庫',
                '常温': '常温',
                '常温（追熟後は冷蔵）': '常温',
                '冷暗所（風通し良く）': '常温'
            };
            
            const mappedLocation = locationMapping[reference.location] || reference.location;
            this.storageLocationSelect.value = mappedLocation;
            
            // 保存期間を数値で抽出（例：「1～2週間」→ 14日、「3～5日」→ 5日）
            const periodText = reference.period;
            let days = this.extractDaysFromPeriod(periodText);
            this.storagePeriodInput.value = days;
            this.storagePeriodHintInput.value = periodText;
            
            if (!this.addedDateInput.value) {
                this.addedDateInput.value = new Date().toISOString().split('T')[0];
            }
            
            // 賞味期限を自動計算
            this.calculateExpiryDate();
        }
    }

    extractDaysFromPeriod(periodText) {
        // 「3～5日」のような形式から最大日数を抽出
        const dayMatch = periodText.match(/(\d+)～?(\d+)?日/);
        if (dayMatch) {
            return dayMatch[2] ? parseInt(dayMatch[2]) : parseInt(dayMatch[1]);
        }
        
        // 「1～2週間」のような形式から週を日に変換
        const weekMatch = periodText.match(/(\d+)～?(\d+)?週間/);
        if (weekMatch) {
            const weeks = weekMatch[2] ? parseInt(weekMatch[2]) : parseInt(weekMatch[1]);
            return weeks * 7;
        }
        
        // その他の場合は7日をデフォルトとする
        return 7;
    }
}

const foodManager = new FoodExpiryManager();
