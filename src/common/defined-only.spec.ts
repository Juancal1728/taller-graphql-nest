import { definedOnly } from './defined-only';

describe('definedOnly', () => {
  it('quita las claves con valor undefined y conserva null y falsy válidos', () => {
    const input = {
      name: 'Alfa',
      description: undefined,
      maxMembers: 0,
      isActive: false,
      extra: null,
    };

    expect(definedOnly(input)).toEqual({
      name: 'Alfa',
      maxMembers: 0,
      isActive: false,
      extra: null,
    });
  });

  it('devuelve un objeto nuevo y no muta el original', () => {
    const input = { name: 'Alfa', description: undefined };
    const result = definedOnly(input);

    expect(result).not.toBe(input);
    expect(input).toHaveProperty('description');
  });
});
