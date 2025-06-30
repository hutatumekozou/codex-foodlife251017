class FoodExpiryManager {
    constructor() {
        this.foods = JSON.parse(localStorage.getItem('foods')) || [];
        this.initializeElements();
        this.bindEvents();
        this.render();
        this.updateExpiryStatus();
        setInterval(() => this.updateExpiryStatus(), 86400000);
    }

    initializeElements() {
        this.foodNameInput = document.getElementById('foodName');
        this.storageLocationSelect = document.getElementById('storageLocation');
        this.storagePeriodInput = document.getElementById('storagePeriod');
        this.expiryDateInput = document.getElementById('expiryDate');
        this.addBtn = document.getElementById('addBtn');
        this.foodItemsContainer = document.getElementById('foodItems');
    }

    bindEvents() {
        this.addBtn.addEventListener('click', () => this.addFood());
        
        [this.foodNameInput, this.storageLocationSelect, this.storagePeriodInput, this.expiryDateInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.addFood();
                }
            });
        });

        this.storagePeriodInput.addEventListener('input', () => this.calculateExpiryDate());
    }

    calculateExpiryDate() {
        const storagePeriod = parseInt(this.storagePeriodInput.value);
        if (storagePeriod > 0) {
            const today = new Date();
            const expiryDate = new Date(today.getTime() + (storagePeriod * 24 * 60 * 60 * 1000));
            this.expiryDateInput.value = expiryDate.toISOString().split('T')[0];
        }
    }

    addFood() {
        const foodName = this.foodNameInput.value.trim();
        const storageLocation = this.storageLocationSelect.value;
        const storagePeriod = this.storagePeriodInput.value;
        const expiryDate = this.expiryDateInput.value;

        if (!foodName || !storageLocation || !storagePeriod || !expiryDate) {
            alert('すべての項目を入力してください');
            return;
        }

        const food = {
            id: Date.now().toString(),
            name: foodName,
            location: storageLocation,
            period: parseInt(storagePeriod),
            expiryDate: expiryDate,
            addedDate: new Date().toISOString().split('T')[0]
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
        this.foodNameInput.value = '';
        this.storageLocationSelect.value = '';
        this.storagePeriodInput.value = '';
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
}

const foodManager = new FoodExpiryManager();