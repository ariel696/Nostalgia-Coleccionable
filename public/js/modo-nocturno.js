/* Activa el ambiente nocturno usando la hora local del dispositivo. */
(function () {
  const HORA_INICIO = 23;
  const HORA_FIN = 5;

  function actualizarModoNocturno() {
    const ahora = new Date();
    const hora = ahora.getHours();
    const esNoche = hora >= HORA_INICIO || hora < HORA_FIN;
    const raiz = document.documentElement;

    raiz.classList.toggle('modo-nocturno', esNoche);
    raiz.dataset.zonaHoraria = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';

    // Revisa justo después del siguiente cambio de minuto, sin mantener un
    // intervalo permanente innecesario.
    const milisegundosHastaElSiguienteMinuto = (60 - ahora.getSeconds()) * 1000 - ahora.getMilliseconds();
    window.setTimeout(actualizarModoNocturno, Math.max(1000, milisegundosHastaElSiguienteMinuto));
  }

  actualizarModoNocturno();
})();
