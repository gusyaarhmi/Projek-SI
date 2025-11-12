document.addEventListener("DOMContentLoaded", function () {
  // Grafik lingkaran (pie chart) - Kondisi Barang
  const pieCtx = document.getElementById("kondisiChart").getContext("2d");
  new Chart(pieCtx, {
    type: "pie",
    data: {
      labels: window.kondisiLabels, // Data kondisi
      datasets: [
        {
          data: window.kondisiCounts, // Data jumlah kondisi
          backgroundColor: [
            "#7987FF",
            "#E697FF",
            "#FFA5CB",
            "#85E3FF",
            "#FFDD94",
          ],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "right",
          labels: {
            boxWidth: 10,
            padding: 20,
          },
        },
      },
    },
  });

  // Toggle Sidebar
  const toggleBtn = document.getElementById("toggleSidebar");
  const sidebar = document.querySelector(".sidebar");
  const mainContent = document.querySelector(".main-content");

  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("hidden");
    mainContent.classList.toggle("sidebar-hidden");
  });
});


