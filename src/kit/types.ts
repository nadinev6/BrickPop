export type KitId =
  | 'classic'
  | 'sakura'
  | 'gingerbread'
  | 'super_evergreen'
  | 'super_sakura'
  | 'winter_cottage';

export type BagId = 1 | 2 | 3;

export type PieceShape =
  | 'brick'
  | 'tile'
  | 'slope'
  | 'round_stud'
  | 'round_plate'
  | 'pyramid_tip'
  | 'star'
  | 'flower'
  | 'flower_crown'
  | 'arch_portal'
  | 'window_frame'
  | 'sleigh_bells'
  | 'lantern'
  | 'holly_wreath'
  | 'snowman'
  | 'snow_flake_bough'
  | 'mailbox';

export type MaterialVariant =
  // Classic Christmas Tree
  | 'abs_brown'
  | 'abs_reddish_brown'
  | 'abs_red'
  | 'abs_pine_deep'
  | 'abs_dark_green'
  | 'abs_green'
  | 'abs_bright_green'
  | 'abs_white'
  | 'abs_royal_blue'
  | 'metal_gold'
  | 'trans_red'
  | 'trans_gold'
  | 'trans_blue'
  | 'trans_yellow_star'
  | 'trans_emerald'
  | 'trans_frost_ice'
  // Sakura Christmas Tree
  | 'abs_bark'
  | 'abs_coral'
  | 'abs_deep_sakura'
  | 'abs_sakura'
  | 'abs_pale_sakura'
  | 'abs_petal_white'
  | 'trans_sakura_pink'
  | 'trans_jade'
  // Gingerbread House
  | 'abs_gingerbread'
  | 'abs_dark_cocoa'
  | 'abs_icing_white'
  | 'abs_peppermint_red'
  | 'abs_mint_green'
  | 'trans_amber_glow'
  | 'trans_berry_candy'
  // Sakura Bonsai extras
  | 'abs_black_pot'
  | 'abs_spring_lime'
  | 'abs_pebble_tan'
  // Winter Cottage materials
  | 'abs_cottage_blue'
  | 'abs_navy_trim'
  | 'abs_stone_gray'
  | 'abs_dark_stone'
  | 'abs_cobble_gray';

export type PieceKind =
  // Classic Kit
  | 'trunk_2x2'
  | 'root_slope_2x2'
  | 'skirt_tile_1x2'
  | 'stand_stud_1x1'
  | 'dark_green_2x4'
  | 'green_2x3'
  | 'green_slope_2x2'
  | 'core_2x2'
  | 'bright_green_slope_2x2'
  | 'bright_green_slope_1x2'
  | 'bright_green_tip_2x2'
  | 'ornament_red_1x1'
  | 'ornament_gold_1x1'
  | 'ornament_blue_1x1'
  | 'snow_plate_1x1'
  | 'star_topper'
  // Sakura Kit
  | 'sakura_trunk_2x2'
  | 'sakura_root_slope_2x2'
  | 'sakura_skirt_tile_1x2'
  | 'sakura_stand_stud_1x1'
  | 'sakura_deep_2x4'
  | 'sakura_mid_2x3'
  | 'sakura_mid_slope_2x2'
  | 'sakura_core_2x2'
  | 'sakura_pale_slope_2x2'
  | 'sakura_pale_slope_1x2'
  | 'sakura_pale_tip_2x2'
  | 'sakura_ornament_pink_1x1'
  | 'sakura_ornament_gold_1x1'
  | 'sakura_ornament_jade_1x1'
  | 'sakura_petal_plate_1x1'
  | 'sakura_star_topper'
  // Gingerbread House Kit
  | 'ginger_cocoa_2x4'
  | 'ginger_cocoa_2x2'
  | 'ginger_icing_tile_1x2'
  | 'ginger_candy_stud_1x1'
  | 'ginger_cookie_2x4'
  | 'ginger_cookie_2x3'
  | 'ginger_cookie_2x2'
  | 'ginger_door_2x2'
  | 'ginger_window_1x2'
  | 'ginger_icing_2x4'
  | 'ginger_icing_2x2'
  | 'ginger_roof_slope_2x2'
  | 'ginger_chimney_2x2'
  | 'ginger_icing_tip_2x2'
  | 'ginger_icing_ridge_2x2'
  | 'ginger_gumdrop_berry_1x1'
  | 'ginger_gumdrop_mint_1x1'
  | 'ginger_icing_puff_1x1'
  | 'ginger_star_topper'
  // Super Evergreen Tree Kit (200 pieces)
  | 'super_trunk_2x2'
  | 'super_root_slope_2x2'
  | 'super_skirt_tile_1x2'
  | 'super_stand_stud_1x1'
  | 'super_gift_blue_2x2'
  | 'super_gift_red_2x2'
  | 'super_gift_ribbon_1x2'
  | 'super_core_2x2'
  | 'super_spruce_2x4'
  | 'super_dark_green_2x4'
  | 'super_green_2x3'
  | 'super_green_slope_2x2'
  | 'super_trans_emerald_2x2'
  | 'super_trans_emerald_plate_2x2'
  | 'super_trans_ice_1x2'
  | 'super_trans_ice_slope_2x2'
  | 'super_bright_green_2x3'
  | 'super_bright_slope_2x2'
  | 'super_crown_ice_slope_2x2'
  | 'super_trans_amber_1x2'
  | 'super_bright_slope_1x2'
  | 'super_bright_tip_2x2'
  | 'super_ornament_red_1x1'
  | 'super_ornament_gold_1x1'
  | 'super_ornament_blue_1x1'
  | 'super_snow_plate_1x1'
  | 'super_star_topper'
  // Sakura Bonsai Tree Kit (300 pieces)
  | 'ssak_stand_foot_2x2'
  | 'ssak_stand_plank_2x4'
  | 'ssak_pot_wall_2x4'
  | 'ssak_pot_corner_2x2'
  | 'ssak_soil_2x4'
  | 'ssak_pebble_tan_1x1'
  | 'ssak_pebble_moss_1x1'
  | 'ssak_root_slope_2x2'
  | 'ssak_trunk_2x2'
  | 'ssak_branch_2x4'
  | 'ssak_branch_2x3'
  | 'ssak_branch_2x2'
  | 'ssak_bark_slope_2x2'
  | 'ssak_bark_twig_1x2'
  | 'ssak_deep_2x3'
  | 'ssak_mid_2x3'
  | 'ssak_trans_pink_1x2'
  | 'ssak_trans_jade_plate_1x2'
  | 'ssak_pale_slope_2x2'
  | 'ssak_trans_pink_slope_2x2'
  | 'ssak_blossom_white_1x1'
  | 'ssak_blossom_pale_1x1'
  | 'ssak_trans_blossom_1x1'
  | 'ssak_ornament_pink_1x1'
  | 'ssak_lime_bud_1x1'
  | 'ssak_crown_blossom'
  // Winter Village Cottage Kit (260 pieces)
  | 'wc_snow_plate_2x4'
  | 'wc_snow_drift_2x2'
  | 'wc_cobble_tile_1x1'
  | 'wc_fence_post_1x2'
  | 'wc_fence_snow_1x2'
  | 'wc_mailbox'
  | 'wc_lantern'
  | 'wc_stone_base_2x4'
  | 'wc_stone_wall_2x2'
  | 'wc_mini_pine_2x2'
  | 'wc_mini_pine_tip_2x2'
  | 'wc_mini_gift_1x1'
  | 'wc_mini_ornament_1x1'
  | 'wc_mini_star_topper'
  | 'wc_snowman'
  | 'wc_arch_portal'
  | 'wc_door_2x2'
  | 'wc_blue_wall_2x4'
  | 'wc_blue_wall_2x3'
  | 'wc_blue_wall_2x2'
  | 'wc_blue_wall_1x2'
  | 'wc_window_amber'
  | 'wc_navy_trim_1x2'
  | 'wc_chimney_2x2'
  | 'wc_winter_trunk_1x1'
  | 'wc_snow_branch'
  | 'wc_birdhouse_1x1'
  | 'wc_roof_slope_2x2'
  | 'wc_roof_snow_2x4'
  | 'wc_roof_ridge_1x2'
  | 'wc_chimney_cap_2x2'
  | 'wc_chimney_snow_1x2'
  | 'wc_sleigh_bells'
  | 'wc_garland_brick_1x2'
  | 'wc_holly_wreath'
  | 'wc_holly_berry_1x1'
  | 'wc_snow_cap_1x1';

export interface PieceDefinition {
  kind: PieceKind;
  name: string;
  shortName: string;
  bagId: BagId;
  totalCount: number;
  width: number; // studs along X at rot=0
  depth: number; // studs along Z at rot=0
  heightPlates: number; // 1 = plate/tile, 3 = full brick, 4 = star
  shape: PieceShape;
  material: MaterialVariant;
  colorHex: string;
  isTranslucent?: boolean;
  isMetallic?: boolean;
  /** Which local (dx, dz) cells at rot=0 expose a usable top stud */
  topStudCells: ReadonlyArray<readonly [number, number]>;
}

export interface StepTarget {
  id: string;
  kind: PieceKind;
  gx: number;
  gy: number; // in plate units (1 plate = 0.4 world units)
  gz: number;
  rot: 0 | 1 | 2 | 3;
}

export interface BuildStep {
  stepNumber: number; // 1..12
  bagId: BagId;
  title: string;
  instruction: string;
  targets: ReadonlyArray<StepTarget>;
}

export interface BagInfo {
  id: BagId;
  label: string;
  subtitle: string;
  totalPieces: number;
}

export interface KitSummary {
  id: KitId;
  name: string;
  tagline: string;
  totalPieces: number;
  initialPiece: PieceKind;
  starPieceKind: PieceKind;
  particleColorHex: number;
  bags: ReadonlyArray<BagInfo>;
}

export interface KitDefinition extends KitSummary {
  pieceOrderByBag: Record<BagId, ReadonlyArray<PieceKind>>;
  steps: ReadonlyArray<BuildStep>;
  finalBricks: ReadonlyArray<PlacedBrick>;
}

export interface KitBundle {
  kit: KitDefinition;
  pieces: Partial<Record<PieceKind, PieceDefinition>>;
}

export interface PlacedBrick {
  instanceId: string;
  kind: PieceKind;
  gx: number;
  gy: number;
  gz: number;
  rot: 0 | 1 | 2 | 3;
  stepNumber?: number;
  targetId?: string;
}

export type BuildMode = 'guided' | 'sandbox';
export type ToolMode = 'place' | 'remove';

export interface HoverPlacementState {
  valid: boolean;
  gx: number;
  gy: number;
  gz: number;
  rot: 0 | 1 | 2 | 3;
  matchedTargetId?: string;
}
