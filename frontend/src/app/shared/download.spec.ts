import { csvCell } from './download';

describe('audit CSV', () => {
  it('quotes embedded delimiters and double quotes', () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
  });

  it('keeps spreadsheet formulas inert', () => {
    expect(csvCell(' =1+1')).toBe('"\' =1+1"');
  });
});
