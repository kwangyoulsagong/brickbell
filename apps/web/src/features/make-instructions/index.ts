import type { InstructionScenes } from './model/instructions';
import type { InstructionSource as PlanSource } from './model/plan';

export { InstructionDialog } from './ui/InstructionDialog';

/** 설명서를 여는 데 필요한 것. 장면 목록과 장면마다의 월드 */
export type InstructionSource = PlanSource & InstructionScenes;
