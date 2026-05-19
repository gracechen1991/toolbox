const inputValue = document.getElementById('inputValue');
const inputBase = document.getElementById('inputBase');
const resultBin = document.getElementById('resultBin');
const resultOct = document.getElementById('resultOct');
const resultDec = document.getElementById('resultDec');
const resultHex = document.getElementById('resultHex');
const copyBinBtn = document.getElementById('copyBinBtn');
const copyOctBtn = document.getElementById('copyOctBtn');
const copyDecBtn = document.getElementById('copyDecBtn');
const copyHexBtn = document.getElementById('copyHexBtn');
const toast = document.getElementById('toast');

function convert() {
    const value = inputValue.value.trim();
    const base = parseInt(inputBase.value);

    if (!value) {
        resultBin.textContent = '-';
        resultOct.textContent = '-';
        resultDec.textContent = '-';
        resultHex.textContent = '-';
        return;
    }

    const num = parseInt(value, base);
    if (isNaN(num)) {
        resultBin.textContent = '无效输入';
        resultOct.textContent = '无效输入';
        resultDec.textContent = '无效输入';
        resultHex.textContent = '无效输入';
        return;
    }

    resultBin.textContent = num.toString(2);
    resultOct.textContent = num.toString(8);
    resultDec.textContent = num.toString(10);
    resultHex.textContent = num.toString(16).toUpperCase();
}

function copyToClipboard(text) {
    if (text === '-' || text === '无效输入') return;
    navigator.clipboard.writeText(text).then(() => {
        showToast('已复制');
    }).catch(() => {
        showToast('复制失败');
    });
}

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

inputValue.addEventListener('input', convert);
inputBase.addEventListener('change', () => {
    inputValue.value = '';
    convert();
});

copyBinBtn.addEventListener('click', () => copyToClipboard(resultBin.textContent));
copyOctBtn.addEventListener('click', () => copyToClipboard(resultOct.textContent));
copyDecBtn.addEventListener('click', () => copyToClipboard(resultDec.textContent));
copyHexBtn.addEventListener('click', () => copyToClipboard(resultHex.textContent));
