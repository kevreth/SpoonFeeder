import { expect, it } from 'vitest';
import {
  insertHandlebars,
  processHandlebars,
} from '../../../main/slide/adoc2html';
import { COURSE_NAME } from '../../../main/dataaccess/webstorage/webStorage';
it('substitute', () => {
  const txt = 'A svg=asdf B table=qwerty C dist=zxcv D';
  const exp = "A {{{svg 'asdf'}}} B table=qwerty C dist=zxcv D";
  const act = insertHandlebars(txt);
  expect(act).toEqual(exp);
});
it('html directive expands to a framework-free sfLoad call', () => {
  COURSE_NAME.set('test');
  const act = processHandlebars(insertHandlebars('A html=tbl B'));
  expect(act).toContain(
    `<div id="html0"></div><script>sfLoad('#html0', "src/courses/test/tbl.html")</script>`,
  );
  expect(act).not.toContain('$(');
});
