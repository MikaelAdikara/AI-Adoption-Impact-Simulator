// File: static/js/script.js

// Fungsi untuk mengupdate nilai di sebelah slider
function updateRangeValue(val, elementId) {
    document.getElementById(elementId).innerText = val;
}

document.addEventListener('DOMContentLoaded', () => {
    
    // --- Ambil Elemen dari HTML ---
    const form = document.getElementById('prediction-form');
    const predictButton = document.getElementById('predictButton');
    
    const initialState = document.getElementById('initialState');
    const loadingState = document.getElementById('loadingState');
    const resultState = document.getElementById('resultState');
    const loadingText = document.getElementById('loadingText');
    
    // Teks untuk animasi loading
    const typingEffectTexts = [
        "Booting AI Core...", "Analyzing Parameters...", "Loading Economic Models...",
        "Querying Neural Network...", "Compiling Projections...", "Finalizing Results..."
    ];
    let typingInterval;

    // --- Fungsi Animasi ---
    function startLoadingAnimation() {
        let textIndex = 0;
        let charIndex = 0;
        loadingText.textContent = '';
        initialState.classList.add('hidden');
        resultState.classList.add('hidden');
        loadingState.classList.remove('hidden');

        typingInterval = setInterval(() => {
            if (charIndex < typingEffectTexts[textIndex].length) {
                loadingText.textContent += typingEffectTexts[textIndex].charAt(charIndex);
                charIndex++;
            } else {
                charIndex = 0;
                textIndex = (textIndex + 1) % typingEffectTexts.length; // Loop kembali ke awal
                setTimeout(() => loadingText.textContent = '', 500);
            }
        }, 100);
    }

    function stopLoadingAnimation() {
        clearInterval(typingInterval);
        loadingState.classList.add('hidden');
    }

    // --- Event Listener untuk Form ---
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        
        // --- UI Changes saat loading ---
        predictButton.disabled = true;
        predictButton.classList.add('loading');
        startLoadingAnimation();

        // --- Kumpulkan Data Form ---
        const data = {
            country: document.getElementById('country').value,
            industry: document.getElementById('industry').value,
            start_year: document.getElementById('start_year').value,
            end_year: document.getElementById('end_year').value,
            start_rate: document.getElementById('start_rate').value,
            end_rate: document.getElementById('end_rate').value
        };

        try {
            // --- Kirim Data ke Backend ---
            const response = await fetch('/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Terjadi kesalahan pada server.');
            }
            
            // --- Terima dan Tampilkan Hasil ---
            const predictions = await response.json();
            stopLoadingAnimation();
            displayResults(predictions, data);

        } catch (error) {
            stopLoadingAnimation();
            resultState.innerHTML = `<div class="text-center text-red-400 p-4"><p><strong>Error:</strong></p><p>${error.message}</p></div>`;
            resultState.classList.remove('hidden');
        } finally {
            // --- Kembalikan UI ke normal ---
            predictButton.disabled = false;
            predictButton.classList.remove('loading');
        }
    });

    // --- Fungsi untuk Menampilkan Hasil ---
    function displayResults(predictions, inputs) {
        if (!predictions || predictions.length === 0) {
            resultState.innerHTML = '<p>Tidak ada hasil untuk ditampilkan.</p>';
            resultState.classList.remove('hidden');
            return;
        }

        // Buat header dinamis
        let tableHTML = `
            <div class="flex flex-col h-full">
                <header class="mb-4">
                    <h2 class="font-orbitron text-2xl text-white">Proyeksi Dampak AI</h2>
                    <p class="text-gray-400">Periode: ${inputs.start_year} - ${inputs.end_year} untuk ${inputs.industry} di ${inputs.country}</p>
                </header>
                <div class="flex-grow overflow-y-auto pr-2">
                    <table class="w-full text-sm text-left">
                        <thead class="text-xs text-cyan-300 uppercase bg-black bg-opacity-20">
                            <tr>
                                <th scope="col" class="px-4 py-3">Tahun</th>
                                <th scope="col" class="px-4 py-3">Adopsi (%)</th>
                                <th scope="col" class="px-4 py-3">Job Loss (%)</th>
                                <th scope="col" class="px-4 py-3">Revenue Inc. (%)</th>
                                <th scope="col" class="px-4 py-3">Trust (%)</th>
                            </tr>
                        </thead>
                        <tbody>`;
        
        // Isi tabel dengan data prediksi
        predictions.forEach(row => {
            tableHTML += `
                <tr class="border-b border-gray-700 hover:bg-black hover:bg-opacity-10">
                    <td class="px-4 py-2 font-orbitron">${row['Year']}</td>
                    <td class="px-4 py-2">${row['AI Adoption Rate (%)'].toFixed(2)}</td>
                    <td class="px-4 py-2 text-red-400">${row['Predicted Job Loss (%)'].toFixed(2)}</td>
                    <td class="px-4 py-2 text-green-400">${row['Predicted Revenue Increase (%)'].toFixed(2)}</td>
                    <td class="px-4 py-2 text-blue-400">${row['Predicted Consumer Trust (%)'].toFixed(2)}</td>
                </tr>`;
        });

        tableHTML += `
                        </tbody>
                    </table>
                </div>
                <p class="text-xs text-center text-gray-500 mt-4">*Data merupakan hasil simulasi dari model machine learning.</p>
            </div>`;
        
        resultState.innerHTML = tableHTML;
        resultState.classList.remove('hidden');
    }
});