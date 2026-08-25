import type { BlueprintNode, TreeBlueprint } from './blueprint'

/**
 * Starter trees, forkable into your own copy.
 *
 * Each is a genuine DAG rather than a checklist: skills converge where the real
 * craft converges. Soldering needs both an understanding of metals and the
 * ability to cut clean joints, and neither alone is enough.
 *
 * Forking copies the structure only. Progress is per person, so both of you can
 * work the same template at your own pace.
 */

const skill = (
  key: string,
  title: string,
  description: string,
  xpValue: number,
): BlueprintNode => ({ key, title, description, tier: 0, xpValue })

export const JEWELLERY_TEMPLATE: TreeBlueprint = {
  title: 'Jewellery Making',
  description: 'Bench skills, from first safety briefing to set stones.',
  themeColor: 'gold',
  nodes: [
    skill(
      'safety',
      'Bench Safety',
      'Ventilation, eye protection, pickle handling, torch discipline.',
      10,
    ),
    skill(
      'metals',
      'Metal Types',
      'Sterling, fine silver, brass, copper. Melting points and work hardening.',
      15,
    ),
    skill(
      'sawing',
      'Sawing',
      'Piercing sheet with a jeweller’s saw. Blade grades and cutting angles.',
      20,
    ),
    skill(
      'filing',
      'Filing',
      'Needle files and emery grades. Getting a true edge before polishing.',
      15,
    ),
    skill('annealing', 'Annealing', 'Softening work-hardened metal without melting it.', 20),
    skill(
      'soldering',
      'Soldering',
      'Hard, medium and easy solder. Heat control and joint preparation.',
      40,
    ),
    skill('casting', 'Casting', 'Lost wax carving, investment, and centrifugal casting.', 50),
    skill('forming', 'Forming', 'Doming, forging and raising sheet into three dimensions.', 35),
    skill(
      'ring-sizing',
      'Ring Sizing',
      'Cutting, closing and re-soldering a shank without losing the round.',
      30,
    ),
    skill(
      'stone-setting',
      'Stone Setting',
      'Seat cutting and burnishing. The gateway to every setting style.',
      45,
    ),
    skill('bezel', 'Bezel Setting', 'Fitting and closing a bezel around a cabochon.', 50),
    skill('prong', 'Prong Setting', 'Building and trimming claws to hold a faceted stone.', 60),
    skill(
      'filigree',
      'Filigree',
      'Twisted wire scrollwork, soldered without collapsing the pattern.',
      70,
    ),
    skill(
      'finishing',
      'Polishing',
      'Tripoli, rouge and the order of grits that gets a mirror finish.',
      25,
    ),
  ],
  edges: [
    { from: 'safety', to: 'metals' },
    { from: 'safety', to: 'sawing' },
    { from: 'sawing', to: 'filing' },
    { from: 'filing', to: 'finishing' },
    { from: 'metals', to: 'annealing' },
    // Soldering converges the material and the cutting branches.
    { from: 'metals', to: 'soldering' },
    { from: 'sawing', to: 'soldering' },
    { from: 'metals', to: 'casting' },
    { from: 'annealing', to: 'forming' },
    { from: 'soldering', to: 'ring-sizing' },
    { from: 'soldering', to: 'stone-setting' },
    { from: 'stone-setting', to: 'bezel' },
    { from: 'stone-setting', to: 'prong' },
    // As does filigree: fine wire work needs both a clean joint and a clean edge.
    { from: 'soldering', to: 'filigree' },
    { from: 'filing', to: 'filigree' },
  ],
}

export const WOODWORKING_TEMPLATE: TreeBlueprint = {
  title: 'Woodworking',
  description: 'Hand tools first, then joinery and finishing.',
  themeColor: 'rust',
  nodes: [
    skill(
      'shop-safety',
      'Shop Safety',
      'Dust, blades, and knowing which way a workpiece will move.',
      10,
    ),
    skill(
      'timber',
      'Reading Timber',
      'Grain direction, movement, and choosing stock that stays flat.',
      15,
    ),
    skill(
      'sharpening',
      'Sharpening',
      'Flattening backs and setting a bevel. Nothing else works without this.',
      25,
    ),
    skill('sawing-wood', 'Hand Sawing', 'Rip and crosscut, following a line on both faces.', 20),
    skill('planing', 'Planing', 'Getting a face flat, an edge square, and stock to thickness.', 35),
    skill('chiselling', 'Chiselling', 'Paring and chopping to a knife line.', 25),
    skill('butt-joint', 'Butt Joints', 'Glue, clamps, and why end grain will not hold.', 15),
    skill('housing', 'Housing Joints', 'Cutting a clean trench across the grain.', 30),
    skill(
      'mortise',
      'Mortise and Tenon',
      'The joint that holds a frame together for a century.',
      60,
    ),
    skill('dovetail', 'Dovetails', 'Through dovetails by hand, cut to fit off the saw.', 70),
    skill(
      'finishing-wood',
      'Finishing',
      'Oil, wax and shellac, and preparing a surface to take them.',
      30,
    ),
  ],
  edges: [
    { from: 'shop-safety', to: 'timber' },
    { from: 'shop-safety', to: 'sharpening' },
    { from: 'sharpening', to: 'sawing-wood' },
    { from: 'sharpening', to: 'chiselling' },
    { from: 'sharpening', to: 'planing' },
    { from: 'timber', to: 'planing' },
    { from: 'sawing-wood', to: 'butt-joint' },
    // Both joints need a saw cut and a chisel to clean it up.
    { from: 'sawing-wood', to: 'housing' },
    { from: 'chiselling', to: 'housing' },
    { from: 'housing', to: 'mortise' },
    { from: 'chiselling', to: 'mortise' },
    { from: 'sawing-wood', to: 'dovetail' },
    { from: 'chiselling', to: 'dovetail' },
    { from: 'planing', to: 'finishing-wood' },
  ],
}

export const TEMPLATES: TreeBlueprint[] = [JEWELLERY_TEMPLATE, WOODWORKING_TEMPLATE]
