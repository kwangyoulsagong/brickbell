export { BRICK_COLORS, BASEPLATE_COLOR, findColor, type BrickColor } from './model/colors';
export {
  addAssembly,
  addBrick,
  assemblyIdOf,
  assemblyPart,
  canCutStep,
  canPlaceInto,
  canSplitSection,
  changeBrick,
  countBuild,
  countScene,
  innerFirst,
  stepCount,
  cutStep,
  deleteAssembly,
  findScene,
  hostsOf,
  isPlaced,
  lastStep,
  MAIN_SCENE,
  NAME_LIMIT,
  placeOfStep,
  removeBricks,
  renameScene,
  renameSection,
  splitOff,
  splitSection,
  type Removal,
  type StepPlace,
} from './model/build';
export { createBuildStore, type BuildState, type BuildStore } from './model/buildStore';
export {
  BRICK_AUTHORS,
  BRICK_PARTS,
  BRICK_THEMES,
  findBrickPart,
  isBaseplate,
  loadThemeParts,
  thumbnailUrl,
  type BrickTheme,
} from './model/parts';
export { BRICK_LIMIT } from './model/savedBuild';
export {
  BRICK_KINDS,
  type Brick,
  type BrickDraft,
  type BrickKind,
  type BrickPart,
  type Scene,
  type SceneBrick,
  type Section,
} from './model/types';
export { expandAssembly, isAssemblyShape, type AssemblyShape, type Piece } from './lib/assembly';
export {
  boundsOfBoxes,
  isPartShape,
  STEPS_PER_UNIT,
  type Box,
  type BrickShape,
  type ConnectorShape,
} from './lib/brickFile';
export { loadBrickShape, loadBrickShapes } from './lib/brickLibrary';
export {
  countParts,
  findGroups,
  groupOfStep,
  indexGroups,
  MOST_IN_STEP,
  splitSteps,
  type AutoStep,
  type PartCount,
} from './lib/buildSteps';
export { createBuildStage, pictureProjector, type BuildStage, type Projector } from './lib/buildStage';
export { createWorld, type BuildWorld, type Hit, type Ray, type Refusal, type WorldRules } from './lib/buildWorld';
export { FLOOR_GRID, floorGridAt } from './lib/floorGrid';
export { countRemoval, createSceneWorlds, isEmptyRemoval, type SceneWorlds, type Trial } from './lib/sceneWorlds';
export type { DrawnBrick } from './lib/brickRenderer';
export { facesOf, type PartFace } from './lib/faces';
export { findSpot, spotOnGrid, type Hand, type Spot } from './lib/findSpot';
export { START_PITCH, START_YAW } from './lib/orbit';
export { solidOf, type Solid } from './lib/solid';
export { composeTurns, FACING_DOWN, FACING_UP, FACING_VECTORS, spinAround, turnFacing, type Steps } from './lib/turns';
export { findClearAngle } from './lib/viewAngles';
