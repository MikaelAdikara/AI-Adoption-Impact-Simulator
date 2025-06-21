// File: static/js/script.js

// Fungsi untuk mengupdate nilai di sebelah slider
function updateRangeValue(val, elementId) {
    document.getElementById(elementId).innerText = val;
}

// Event listener ini akan berjalan setelah semua konten HTML dimuat
document.addEventListener('DOMContentLoaded', () => {
    
    // --- Ambil Elemen dari HTML ---
    const countrySelect = document.getElementById('country');
    const industrySelect = document.getElementById('industry');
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
        // Sembunyikan panel awal dan hasil
        initialState.classList.add('hidden');
        resultState.classList.add('hidden');
        // Tampilkan panel loading
        loadingState.classList.remove('hidden');

        typingInterval = setInterval(() => {
            if (charIndex < typingEffectTexts[textIndex].length) {
                loadingText.textContent += typingEffectTexts[textIndex].charAt(charIndex);
                charIndex++;
            } else {
                charIndex = 0;
                textIndex = (textIndex + 1) % typingEffectTexts.length; // Loop kembali ke awal
                setTimeout(() => { loadingText.textContent = '' }, 500); // Jeda sebelum teks baru
            }
        }, 100);
    }

    function stopLoadingAnimation() {
        clearInterval(typingInterval);
        loadingState.classList.add('hidden');
    }

    // --- LOGIKA DROPDOWN DINAMIS ---
    async function updateIndustries() {
        const selectedCountry = countrySelect.value;
        industrySelect.innerHTML = '<option>Loading industries...</option>'; // Tampilkan pesan loading
        industrySelect.disabled = true; // Nonaktifkan dropdown selama loading
        
        try {
            // Panggil API baru yang kita buat di Flask untuk mendapatkan industri
            const response = await fetch(`/get_industries/${selectedCountry}`);
            if (!response.ok) throw new Error('Failed to load industries.');
            
            const industries = await response.json();
            
            industrySelect.innerHTML = ''; // Kosongkan pilihan yang ada
            if (industries.length > 0) {
                industries.forEach(industry => {
                    const option = document.createElement('option');
                    option.value = industry;
                    option.textContent = industry;
                    industrySelect.appendChild(option);
                });
                industrySelect.disabled = false; // Aktifkan kembali dropdown
            } else {
                industrySelect.innerHTML = '<option>No industries found</option>';
            }
        } catch (error) {
            industrySelect.innerHTML = `<option>${error.message}</option>`;
        }
    }

    // Panggil fungsi `updateIndustries` setiap kali pilihan negara berubah
    countrySelect.addEventListener('change', updateIndustries);
    
    // Panggil sekali saat halaman pertama kali dimuat untuk mengisi industri awal
    updateIndustries();

    // --- EVENT LISTENER UNTUK SUBMIT FORM ---
    form.addEventListener('submit', async (event) => {
        event.preventDefault(); // Mencegah halaman refresh saat submit
        
        // --- UI Changes saat loading ---
        predictButton.disabled = true;
        predictButton.classList.add('loading');
        startLoadingAnimation();

        // --- Kumpulkan Data Form untuk dikirim ke backend ---
        const data = {
            country: document.getElementById('country').value,
            industry: document.getElementById('industry').value,
            start_year: document.getElementById('start_year').value,
            end_year: document.getElementById('end_year').value,
            start_rate: document.getElementById('start_rate').value,
            end_rate: document.getElementById('end_rate').value
        };

        try {
            // --- Kirim Data ke Backend (API call) ---
            const response = await fetch('/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const responseData = await response.json();
            
            if (!response.ok) {
                // Tangani error yang dikirim dari server (misal: ValueError)
                throw new Error(responseData.error || 'An unknown server error occurred.');
            }
            
            // --- Terima dan Tampilkan Hasil ---
            stopLoadingAnimation();
            displayResults(responseData, data);

        } catch (error) {
            stopLoadingAnimation();
            resultState.innerHTML = `<div class="text-center text-red-400 p-4"><p><strong>Error:</strong></p><p>${error.message}</p></div>`;
            resultState.classList.remove('hidden');
        } finally {
            // --- Kembalikan UI ke keadaan normal setelah selesai ---
            predictButton.disabled = false;
            predictButton.classList.remove('loading');
        }
    });

    // --- FUNGSI UNTUK MENAMPILKAN HASIL ---
    function displayResults(predictions, inputs) {
        if (!predictions || predictions.length === 0) {
            resultState.innerHTML = '<p>No results to display.</p>';
            resultState.classList.remove('hidden');
            return;
        }

        // Buat header dinamis untuk tabel hasil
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
        
        // Isi setiap baris tabel dengan data prediksi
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