// ==========================================
// 🧠 ЯДРО КЕШУВАННЯ (SmartCache Pro)
// ==========================================

const SystemStats = {
    hits: 0, misses: 0,
    register(type) {
        this[type]++;
        document.getElementById(`val${type.charAt(0).toUpperCase() + type.slice(1)}`).innerText = this[type];
    }
};

/** 1. Класична мемоізація (LRU підхід) */
const buildMemoizer = (fn, cacheLimit = 50) => {
    const memory = new Map();
    return (...args) => {
        const key = JSON.stringify(args);
        if (memory.has(key)) {
            SystemStats.register('hits');
            const data = memory.get(key);
            memory.delete(key); memory.set(key, data); // LRU Bump
            return data;
        }
        SystemStats.register('misses');
        const computed = fn(...args);
        memory.set(key, computed);
        if (memory.size > cacheLimit) memory.delete(memory.keys().next().value);
        return computed;
    };
};

/** 2. Мемоізація зі специфічним ключем */
const buildKeyedMemoizer = (keyExtractor, fn) => {
    const memory = new Map();
    return (...args) => {
        const key = keyExtractor(...args);
        if (memory.has(key)) { SystemStats.register('hits'); return memory.get(key); }
        SystemStats.register('misses');
        const res = fn(...args);
        memory.set(key, res);
        return res;
    };
};

/** 3. Мемоізація асинхронних операцій */
const buildAsyncMemoizer = (promiseFn) => {
    const memory = new Map();
    return async (...args) => {
        const key = JSON.stringify(args);
        if (memory.has(key)) { SystemStats.register('hits'); return memory.get(key); }
        SystemStats.register('misses');
        const activePromise = promiseFn(...args);
        memory.set(key, activePromise);
        return activePromise;
    };
};

/** 4. Мемоізація з терміном придатності (TTL) */
const buildTtlMemoizer = (fn, timeToLive) => {
    const memory = new Map();
    return (...args) => {
        const key = JSON.stringify(args);
        const timestamp = Date.now();
        if (memory.has(key) && memory.get(key).expires > timestamp) {
            SystemStats.register('hits');
            return memory.get(key).data;
        }
        SystemStats.register('misses');
        const data = fn(...args);
        memory.set(key, { data, expires: timestamp + timeToLive });
        return data;
    };
};

// ==========================================
// 🚀 ПІДКЛЮЧЕННЯ ДО ІНТЕРФЕЙСУ
// ==========================================

const updateUI = (id, text) => document.getElementById(id).innerText = text;

// 1. Math (Прості числа)
const findNthPrime = (n) => {
    let count = 0, num = 2;
    while (count < n) {
        let isPrime = true;
        for (let i = 2; i <= Math.sqrt(num); i++) {
            if (num % i === 0) { isPrime = false; break; }
        }
        if (isPrime) count++;
        if (count === n) return num;
        num++;
    }
};
const smartPrime = buildMemoizer(findNthPrime);

document.getElementById('btnMathClear').onclick = () => {
    updateUI('resMath', '⏳ Обчислення (може зайняти 1-2 сек)...');
    setTimeout(() => {
        const start = performance.now();
        const res = findNthPrime(20000);
        updateUI('resMath', `Результат: ${res} | Витрачено: ${(performance.now() - start).toFixed(0)} мс`);
    }, 50);
};

document.getElementById('btnMathCached').onclick = () => {
    const start = performance.now();
    const res = smartPrime(20000);
    updateUI('resMath', `Результат: ${res} | Витрачено: ${(performance.now() - start).toFixed(2)} мс`);
};

// 2. Custom Key
const generateReport = (user) => `Звіт згенеровано для користувача ${user.role} (ID: ${user.id})`;
const cachedReport = buildKeyedMemoizer(u => u.id, generateReport);
document.getElementById('btnReport').onclick = () => {
    updateUI('resReport', cachedReport({ id: 105, role: 'Admin' }));
};

// 3. Async DB
const fakeDbRequest = async (userId) => {
    return new Promise(resolve => setTimeout(() => resolve(`{ name: "Богдан", role: "Dev", id: ${userId} }`), 1500));
};
const cachedDb = buildAsyncMemoizer(fakeDbRequest);
document.getElementById('btnDb').onclick = async () => {
    updateUI('resDb', '⏳ Завантаження з бази...');
    const start = performance.now();
    const data = await cachedDb(99);
    updateUI('resDb', `Дані: ${data}\nЧас: ${(performance.now() - start).toFixed(0)} мс`);
};

// 4. TTL
const getCryptoRate = () => `1 BTC = $${(60000 + Math.random() * 1000).toFixed(2)}`;
const cachedRate = buildTtlMemoizer(getCryptoRate, 4000); // 4 секунди життя
document.getElementById('btnRates').onclick = () => {
    updateUI('resRates', `Поточний курс: ${cachedRate()}`);
};