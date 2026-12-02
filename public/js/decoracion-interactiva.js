/* Interacciones decorativas de la escena navideña de la portada. */
(function () {
  const arbol = document.querySelector('.arbol-navidad');
  const chimenea = document.querySelector('.chimenea-navidad');

  if (!arbol || !chimenea) return;

  let estadoLuces = 0;
  const totalEstados = 6;
  const nombresEstados = [
    'apagadas',
    'doradas y naranjas',
    'rojas, verdes y doradas',
    'azules y violetas',
    'rosadas y multicolor',
    'blancas, doradas y rojas'
  ];

  function cambiarLuces() {
    arbol.classList.remove(...Array.from({ length: totalEstados }, (_, indice) => `luces-estado-${indice}`));
    estadoLuces = (estadoLuces + 1) % totalEstados;
    arbol.classList.add(`luces-estado-${estadoLuces}`);
    arbol.setAttribute('aria-label', `Árbol de Navidad: luces ${nombresEstados[estadoLuces]}. Haz clic para cambiar`);
  }

  function activarConTeclado(evento, accion) {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      accion();
    }
  }

  arbol.addEventListener('click', cambiarLuces);
  arbol.addEventListener('keydown', (evento) => activarConTeclado(evento, cambiarLuces));

  function avivarFuego() {
    chimenea.classList.remove('fuego-impulsado');
    void chimenea.offsetWidth;
    chimenea.classList.add('fuego-impulsado');
  }

  chimenea.addEventListener('click', avivarFuego);
  chimenea.addEventListener('keydown', (evento) => activarConTeclado(evento, avivarFuego));
})();
