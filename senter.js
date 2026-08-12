// ============================================================
//  SENTER - Flashlight Controller (REAL FLASHLIGHT!)
//  Bekerja di Android (Chrome 89+) dan beberapa browser modern
//  Menggunakan MediaStream Image Capture API
// ============================================================

// ============================================================
//  ELEMEN DOM
// ============================================================

const statusText = document.getElementById('statusText');
const statusIndicator = document.getElementById('statusIndicator');
const btnOn = document.getElementById('btnOn');
const btnOff = document.getElementById('btnOff');
const footerText = document.getElementById('footerText');
const body = document.body;

// ============================================================
//  VARIABEL STATE
// ============================================================

let isFlashOn = false;
let track = null;
let imageCapture = null;
let isSupported = false;

// ============================================================
//  CEK DUKUNGAN BROWSER
// ============================================================

function checkSupport() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return false;
    }
    if (!('ImageCapture' in window)) {
        return false;
    }
    return true;
}

// ============================================================
//  INISIALISASI KAMERA (untuk akses flashlight)
// ============================================================

async function initCamera() {
    try {
        // Coba ambil stream dari kamera belakang
        const constraints = {
            video: {
                facingMode: { exact: 'environment' },
                width: { ideal: 320 },
                height: { ideal: 240 }
            }
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        track = stream.getVideoTracks()[0];

        if (!track) {
            throw new Error('Tidak ada track video');
        }

        imageCapture = new ImageCapture(track);

        // Coba cek apakah track mendukung torch
        const capabilities = track.getCapabilities();
        if (!capabilities || !capabilities.torch) {
            throw new Error('Flashlight tidak didukung oleh perangkat ini');
        }

        isSupported = true;
        footerText.textContent = '✅ Flashlight siap digunakan';
        footerText.className = 'footer-text success';
        btnOn.disabled = false;
        btnOff.disabled = false;

        console.log('✅ Flashlight ready!');
        return true;

    } catch (error) {
        console.error('Error init camera:', error);

        // Coba alternatif: tanpa exact facingMode
        try {
            const constraints2 = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 320 },
                    height: { ideal: 240 }
                }
            };

            const stream2 = await navigator.mediaDevices.getUserMedia(constraints2);
            track = stream2.getVideoTracks()[0];

            if (!track) {
                throw new Error('Tidak ada track video');
            }

            imageCapture = new ImageCapture(track);
            const capabilities = track.getCapabilities();

            if (!capabilities || !capabilities.torch) {
                throw new Error('Flashlight tidak didukung');
            }

            isSupported = true;
            footerText.textContent = '✅ Flashlight siap digunakan';
            footerText.className = 'footer-text success';
            btnOn.disabled = false;
            btnOff.disabled = false;

            console.log('✅ Flashlight ready (alternate mode)!');
            return true;

        } catch (error2) {
            console.error('Error init camera (alternate):', error2);
            showError('❌ Flashlight tidak tersedia. Pastikan:\n- Pakai Chrome di Android\n- HP punya flash\n- Beri izin kamera');
            return false;
        }
    }
}

// ============================================================
//  FUNGSI MENYALAKAN FLASHLIGHT
// ============================================================

async function turnFlashOn() {
    if (!isSupported || !imageCapture || !track) {
        showError('Flashlight belum siap. Coba refresh halaman.');
        return;
    }

    try {
        // Apply torch setting
        await track.applyConstraints({
            advanced: [{ torch: true }]
        });

        isFlashOn = true;
        updateUI(true);
        footerText.textContent = '🔦 Flashlight menyala!';
        footerText.className = 'footer-text';

        console.log('🔥 Flash ON');

    } catch (error) {
        console.error('Error turning ON:', error);
        showError('❌ Gagal menyalakan flashlight');

        // Coba method alternatif dengan ImageCapture
        try {
            await imageCapture.setOptions({ torched: true });
            isFlashOn = true;
            updateUI(true);
            footerText.textContent = '🔦 Flashlight menyala!';
            footerText.className = 'footer-text';
            console.log('🔥 Flash ON (alternate method)');
        } catch (e2) {
            console.error('Alternate method failed:', e2);
            showError('❌ Gagal menyalakan flashlight');
        }
    }
}

// ============================================================
//  FUNGSI MEMATIKAN FLASHLIGHT
// ============================================================

async function turnFlashOff() {
    if (!isSupported || !track) {
        showError('Flashlight belum siap.');
        return;
    }

    try {
        // Matikan torch
        await track.applyConstraints({
            advanced: [{ torch: false }]
        });

        isFlashOn = false;
        updateUI(false);
        footerText.textContent = '⚪ Flashlight mati';
        footerText.className = 'footer-text';

        console.log('💡 Flash OFF');

    } catch (error) {
        console.error('Error turning OFF:', error);

        // Coba method alternatif
        try {
            if (imageCapture) {
                await imageCapture.setOptions({ torched: false });
            }
            isFlashOn = false;
            updateUI(false);
            footerText.textContent = '⚪ Flashlight mati';
            footerText.className = 'footer-text';
            console.log('💡 Flash OFF (alternate method)');
        } catch (e2) {
            console.error('Alternate method failed:', e2);
            showError('❌ Gagal mematikan flashlight');
        }
    }
}

// ============================================================
//  UPDATE UI
// ============================================================

function updateUI(state) {
    isFlashOn = state;

    // Status Text
    statusText.textContent = state ? 'ON' : 'OFF';
    statusText.className = 'status-text' + (state ? ' on' : '');

    // Status Indicator
    statusIndicator.className = 'status-indicator' + (state ? ' on' : '');

    // Background
    body.className = state ? 'flash-on' : '';

    // Tombol aktif
    btnOn.className = 'btn btn-on' + (state ? ' active' : '');
    btnOff.className = 'btn btn-off' + (!state ? ' active' : '');
}

// ============================================================
//  TAMPILKAN ERROR
// ============================================================

function showError(msg) {
    footerText.textContent = msg;
    footerText.className = 'footer-text error';
    btnOn.disabled = true;
    btnOff.disabled = true;
    console.error('❌', msg);
}

// ============================================================
//  EVENT HANDLER
// ============================================================

// Tombol ON
btnOn.addEventListener('click', function(e) {
    e.preventDefault();
    if (!btnOn.disabled) {
        turnFlashOn();
        if (navigator.vibrate) navigator.vibrate(10);
    }
});

// Tombol OFF
btnOff.addEventListener('click', function(e) {
    e.preventDefault();
    if (!btnOff.disabled) {
        turnFlashOff();
        if (navigator.vibrate) navigator.vibrate(10);
    }
});

// Keyboard: 1=ON, 2=OFF
document.addEventListener('keydown', function(e) {
    if (e.key === '1') {
        if (!btnOn.disabled) turnFlashOn();
        e.preventDefault();
    } else if (e.key === '2') {
        if (!btnOff.disabled) turnFlashOff();
        e.preventDefault();
    }
});

// ============================================================
//  INITIALISASI
// ============================================================

// Cek support dulu
if (!checkSupport()) {
    showError('❌ Browser tidak mendukung flashlight.\nGunakan Chrome di Android.');
    btnOn.disabled = true;
    btnOff.disabled = true;
} else {
    // Inisialisasi kamera
    initCamera();
}

// Matikan flashlight saat halaman ditutup
window.addEventListener('beforeunload', function() {
    if (isFlashOn) {
        turnFlashOff();
    }
});

// Jika halaman di-refresh, matikan flashlight
window.addEventListener('pagehide', function() {
    if (isFlashOn) {
        try {
            if (track) {
                track.applyConstraints({ advanced: [{ torch: false }] });
            }
        } catch (e) {}
    }
});

console.log('========================================');
console.log('🔦 SENTER - Flashlight Controller');
console.log('📱 Buka di Chrome (Android) untuk flashlight asli');
console.log('🔄 Refresh jika flashlight tidak muncul');
console.log('========================================');