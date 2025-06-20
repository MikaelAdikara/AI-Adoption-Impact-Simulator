// File: static/js/script.js

// Event listener ini akan berjalan setelah semua konten HTML dimuat
document.addEventListener('DOMContentLoaded', () => {

    const form = document.getElementById('prediction-form');
    const resultsContainer = document.getElementById('results-table');

    // Menangani event saat tombol 'submit' pada form diklik
    form.addEventListener('submit', async (event) => {
        event.preventDefault(); // Mencegah halaman refresh

        resultsContainer.innerHTML = '<p>Loading...</p>';

        // Mengambil semua data dari form
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            // Mengirim data ke endpoint /predict di server Flask
            const response = await fetch('/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data) // Mengubah data menjadi format JSON
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'An unknown error occurred.');
            }

            // Menerima hasil prediksi dari server
            const predictions = await response.json();

            // Menampilkan hasil dalam bentuk tabel
            displayResults(predictions);

        } catch (error) {
            resultsContainer.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
        }
    });

    // Fungsi untuk membuat tabel HTML dari data hasil prediksi
    function displayResults(data) {
        if (!data || data.length === 0) {
            resultsContainer.innerHTML = '<p>No results to display.</p>';
            return;
        }

        let tableHTML = '<table><thead><tr>';
        Object.keys(data[0]).forEach(key => {
            tableHTML += `<th>${key}</th>`;
        });
        tableHTML += '</tr></thead><tbody>';

        data.forEach(row => {
            tableHTML += '<tr>';
            Object.values(row).forEach(value => {
                tableHTML += `<td>${typeof value === 'number' ? value.toFixed(2) : value}</td>`;
            });
            tableHTML += '</tr>';
        });

        tableHTML += '</tbody></table>';

        resultsContainer.innerHTML = tableHTML;
    }
});