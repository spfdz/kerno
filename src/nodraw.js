/* ---------- dibujar, apagado ----------
   Los dibujos, los cuadernos a mano, escribir encima de un PDF, la pizarra, la cinta y la clase grabada están en src/draw/ y la
   app no los lleva todavía. Esto es lo que el resto de Kerno les pregunta. Para volver a ponerlos, src/draw/README.md. */
const DW = null; // no hay ningún dibujo abierto
const isInk = () => false;
const blkRefs = b => b.text; // los archivos que usa una línea
const blkText = b => ocOf(b.text); // lo que se lee en sus fotos
