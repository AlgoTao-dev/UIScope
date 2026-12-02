import { describe, expect, it } from 'vitest';
import { isStylePathExcluded } from '../scan/style-path.js';

describe('isStylePathExcluded', () => {
  it('matches glob suffix', () => {
    expect(
      isStylePathExcluded('D:/app/assets/css/site-layout.css', ['**/site-layout.css']),
    ).toBe(true);
    expect(isStylePathExcluded('D:/app/foo.css', ['**/site-layout.css'])).toBe(false);
  });
});