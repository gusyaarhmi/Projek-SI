document.addEventListener('click', () => {
  const inputs = document.querySelectorAll('input[required], select[required], textarea[required]');
  inputs.forEach(input => {
    input.oninvalid = function() {
      this.setCustomValidity('Harap isi bagian ini.');
    };
    input.oninput = function() {
      this.setCustomValidity('');
    };
  });
});
