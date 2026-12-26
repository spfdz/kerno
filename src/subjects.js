/* ---------- las asignaturas, apagadas ----------
   El modo Estudio está sin terminar en src/study/ y la app no lo lleva. Estas son las preguntas que el resto de Kerno le
   hace, contestadas como si no hubiera ninguna asignatura. Para volver a ponerlo, src/study/README.md. */
const ST = null; // no hay ninguna sesión de estudio en marcha
const sbAll = () => [], sbOther = () => [], sbNotes = () => [], sbExams = () => [], sbUp = () => '', sbExRow = () => '', sbHead = () => '', sbPage = () => '', sbSide = () => '', studyHTML = () => '', sbOn = () => false, sbHas = () => false, sbAsk = () => {};
const sbIn = (f, p) => p === f || p.startsWith(f + '/');
const homeTab = () => 'today';
const cardExam = () => S.settings.exam;
