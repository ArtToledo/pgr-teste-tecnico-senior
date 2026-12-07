(function () {
  var tema = null;
  try {
    tema = localStorage.getItem('cr-tema');
  } catch (erro) {
    tema = null;
  }
  if (tema === 'claro' || tema === 'escuro') document.documentElement.dataset.tema = tema;
})();
