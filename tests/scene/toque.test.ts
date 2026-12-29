import { describe, expect, it } from 'vitest';
import { maisPerto } from '../../src/scene/toque';

const alvos = [{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 130, y: 100 }];

describe('maisPerto', () => {
  it('escolhe o alvo mais próximo do dedo', () => {
    expect(maisPerto({ x: 118, y: 102 }, alvos, 40)).toBe('b');
    expect(maisPerto({ x: 101, y: 90 }, alvos, 40)).toBe('a');
  });

  it('longe de tudo, ou sem alvos, não escolhe nada', () => {
    expect(maisPerto({ x: 300, y: 300 }, alvos, 40)).toBeNull();
    expect(maisPerto({ x: 100, y: 100 }, [], 40)).toBeNull();
  });
});
