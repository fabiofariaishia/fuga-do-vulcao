import { describe } from 'vitest';
import * as motor from '../../src/engine/motor';
import { cobrir } from './cobertura';
import { MOTOR_PRONTO } from './motor-pronto';

describe.skipIf(!MOTOR_PRONTO)('motor real', () => cobrir(motor, 6));
