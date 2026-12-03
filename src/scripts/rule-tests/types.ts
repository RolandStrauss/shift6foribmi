import type { Shift6ConfigInput } from '../../config/schema';

export interface Case {
  name: string;
  input: string;
  mustInclude: string[];
  mustExclude?: string[];
  expectedOutput?: string;
  config?: Shift6ConfigInput;
}
