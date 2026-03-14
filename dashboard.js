let globalData = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    loadData();
});

async function loadData() {
    const response = await fetch('/api/data');
    globalData = await response.json();
    
    if (globalData.length > 0) {
        populateCountryDropdown();
        setDefaultDates();
        updateCharts();
    }
}

function populateCountryDropdown() {
    const countries = [...new Set(globalData.map(d => d.Country))].sort();
    const select = document.getElementById('countrySelect');
    
    // Clear existing except "All"
    select.innerHTML = '<option value="All">All Countries</option>';
    
    countries.forEach(country => {
        const opt = document.createElement('option');
        opt.value = country;
        opt.innerHTML = country;
        select.appendChild(opt);
    });
}

function setDefaultDates() {
    const dates = globalData.map(d => new Date(d.Date));
    const minDate = new Date(Math.min(...dates)).toISOString().split('T')[0];
    const maxDate = new Date(Math.max(...dates)).toISOString().split('T')[0];
    
    document.getElementById('startDate').value = minDate;
    document.getElementById('endDate').value = maxDate;
}

function updateCharts() {
    const selectedCountry = document.getElementById('countrySelect').value;
    const startDate = new Date(document.getElementById('startDate').value);
    const endDate = new Date(document.getElementById('endDate').value);

    // Filter Data
    let filtered = globalData.filter(d => {
        const date = new Date(d.Date);
        const countryMatch = (selectedCountry === "All" || d.Country === selectedCountry);
        const dateMatch = (date >= startDate && date <= endDate);
        return countryMatch && dateMatch;
    });

    renderHeatmap(filtered);
    renderTimeSeries(filtered);
}

function renderHeatmap(data) {
    const trace = {
        type: 'scattergeo',
        locationmode: 'country names',
        lat: data.map(d => d.Latitude),
        lon: data.map(d => d.Longitude),
        text: data.map(d => `${d.Country}: ${d.Temperature}°C`),
        mode: 'markers',
        marker: {
            size: 10,
            color: data.map(d => d.Temperature),
            colorscale: 'YlOrRd',
            reversescale: false,
            opacity: 0.8,
            colorbar: {
                title: 'Temp °C',
                thickness: 15
            }
        }
    };

    const layout = {
        title: 'Temperature Intensity By Location',
        geo: {
            projection: { type: 'robinson' },
            showland: true,
            landcolor: 'rgb(243, 243, 243)',
            countrycolor: 'rgb(204, 204, 204)'
        },
        margin: { l: 0, r: 0, b: 0, t: 40 }
    };

    Plotly.newPlot('heatmap', [trace], layout);
}

function renderTimeSeries(data) {
    // Sort data for clean line plotting
    data.sort((a, b) => new Date(a.Date) - new Date(b.Date));

    // If "All" selected, we group/average by date to avoid a messy zigzag
    const selectedCountry = document.getElementById('countrySelect').value;
    let plotData = data;

    const trace = {
        x: plotData.map(d => d.Date),
        y: plotData.map(d => d.Temperature),
        type: 'scatter',
        mode: 'lines+markers',
        line: { color: '#e74c3c' },
        name: 'Temperature'
    };

    const layout = {
        xaxis: { title: 'Date' },
        yaxis: { title: 'Temperature (°C)' },
        margin: { l: 50, r: 20, b: 50, t: 20 },
        hovermode: 'closest'
    };

    Plotly.newPlot('timeseries', [trace], layout);
}

async function uploadCSV() {
    const fileInput = document.getElementById('csvUpload');
    if (fileInput.files.length === 0) return alert("Select a file");

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    const response = await fetch('/upload', {
        method: 'POST',
        body: formData
    });

    if (response.ok) {
        alert("Success!");
        loadData();
    } else {
        alert("Error uploading file");
    }
}