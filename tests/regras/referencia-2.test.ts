/** Ensaio do próprio harness: mesma cobertura com o motor de referência (não confere o motor real). */
import { cobrir } from './cobertura';
import { referencia } from './referencia';

cobrir(referencia, 1);
