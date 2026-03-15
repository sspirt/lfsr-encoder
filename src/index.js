const btnOpen = document.getElementById("btnOpen");
const fileInput = document.getElementById("fileInput");
const fileName = document.getElementById("fileName");
const bitsOriginal = document.getElementById("bitsOriginal");
const registerInput = document.getElementById("registerInput");
const bitCounter = document.getElementById("bitCounter");
const bitsKey = document.getElementById("bitsKey");
const btnEncrypt = document.getElementById("btnEncrypt");
const bitsResult = document.getElementById("bitsResult");
const btnSave = document.getElementById("btnSave");

let fileBytes = null;
let keyBytes = null;
let resultBytes = null;
let toastTimer = null;

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

btnOpen.addEventListener("click", () => {
    fileInput.click();
})

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    fileName.textContent = file.name;
    const reader = new FileReader();
    reader.onload = (e) => {
        fileBytes = new Uint8Array(e.target.result);
        const preview = fileBytes.slice(0, 200);
        const bits = Array.from(preview).map(byte => byte.toString(2).padStart(8, "0")).join(" ");
        bitsOriginal.value = fileBytes.length > 200
            ? bits + `\nещё ${fileBytes.length - 200} байт, всего ${fileBytes.length} байт`
            : bits;
        generateKeyPreview();
    }
    reader.readAsArrayBuffer(file);
    fileInput.value = '';
    bitsResult.value = '';
    resultBytes = null;
})

registerInput.addEventListener("input", () => {
    const value = registerInput.value;
    const filtered = value.replace(/[^01]/g, "");
    if (value !== filtered) {
        registerInput.value = filtered;
        showToast("Допустимы только 0 и 1");
    }
    const isValid = filtered.length === 37;
    bitCounter.textContent = `${filtered.length} / 37`;
    bitCounter.classList.toggle("full", isValid);
    registerInput.classList.toggle("valid", isValid);
    registerInput.classList.toggle("invalid", filtered.length > 0 && !isValid);
    generateKeyPreview();
})

function lfsrNextBit(state) {
    const outBit = state[0];
    const newBit = state[0] ^ state[25] ^ state[27] ^ state[35];
    state.copyWithin(0, 1);
    state[36] = newBit;
    return outBit;
}

function generateKeyPreview() {
    const value = registerInput.value;
    if (fileBytes === null || value.length !== 37 || value.replace(/[01]/g, "").length > 0) {
        bitsKey.value = '';
        return;
    }
    const state = new Uint8Array(Array.from(value).map(Number));
    keyBytes = [];
    for (let i = 0; i < fileBytes.length; i++) {
        let keyByte = 0;
        for (let b = 0; b < 8; b++) {
            keyByte = (keyByte << 1) | lfsrNextBit(state);
        }
        keyBytes.push(keyByte);
    }
    const preview = keyBytes.slice(0, 200);
    const bits = preview.map(byte => byte.toString(2).padStart(8, "0")).join(" ");
    bitsKey.value = fileBytes.length > 200
        ? bits + `\nещё ${fileBytes.length - 200} байт ключа, всего ${fileBytes.length} байт`
        : bits;
}

btnEncrypt.addEventListener("click", () => {
    if (fileBytes === null) {
        showToast("Загрузите исходный файл");
        return;
    }
    if (keyBytes === null) {
        showToast("Введите начальное состояние регистра");
        return;
    }
    resultBytes = new Uint8Array(fileBytes.length);
    for (let i = 0; i < fileBytes.length; i++) {
        resultBytes[i] = fileBytes[i] ^ keyBytes[i];
    }
    const preview = resultBytes.slice(0, 200);
    const bits = Array.from(preview).map(byte => byte.toString(2).padStart(8, "0")).join(" ");
    bitsResult.value = fileBytes.length > 200
        ? bits + `\nещё ${fileBytes.length - 200} байт, всего ${fileBytes.length} байт`
        : bits;
});

btnSave.addEventListener("click", () => {
    if (resultBytes === null) {
        showToast("Сначала зашифруйте файл");
        return;
    }
    const blob = new Blob([resultBytes], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "result.bin";
    a.click();
    URL.revokeObjectURL(url);
})
