import type { BlueprintNode, TreeBlueprint } from '../graph/blueprint'

/**
 * A starter bucket list.
 *
 * The point of it being a graph rather than a list is visible in the edges. You
 * cannot dive the reef before you are certified to, and paying for the trip
 * before the course is money sitting idle — so the allocator is told to fund the
 * course first, and it is the edges that tell it. A flat list of thirteen
 * wishes cannot say that.
 *
 * Costs are estimates, in pence, and generous rather than optimistic. They are
 * what the list suggests; a goal is what someone actually commits to.
 */

const pounds = (amount: number) => Math.round(amount * 100)

const item = (
  key: string,
  title: string,
  description: string,
  cost: number,
  xpValue: number,
): BlueprintNode => ({
  key,
  title,
  description,
  tier: 0,
  xpValue,
  ...(cost > 0 ? { costPence: pounds(cost) } : {}),
})

export const SHARED_LIFE_TEMPLATE: TreeBlueprint = {
  title: 'Things to do together',
  description: 'Thirteen of them, in the order they actually have to happen.',
  themeColor: 'jade',
  kind: 'bucket',
  nodes: [
    item(
      'passports',
      'Passports in date',
      'Two renewals. Unglamorous, and four of these wait on it.',
      176,
      20,
    ),
    item(
      'travel-fund',
      'A standing travel fund',
      'Enough put by that a trip is a decision rather than a scramble.',
      2000,
      40,
    ),
    item(
      'dive-course',
      'Learn to dive',
      'PADI open water, four dives and a theory paper.',
      550,
      50,
    ),
    item(
      'dive-advanced',
      'Advanced open water',
      'Deep and navigation specialities. What the good sites ask for.',
      450,
      60,
    ),
    item(
      'reef',
      'Dive the Great Barrier Reef',
      'Flights, a liveaboard, and the certification to be allowed on it.',
      4800,
      120,
    ),
    item(
      'bikes',
      'A pair of touring bikes',
      'Steel frames, racks, and panniers that fit.',
      1600,
      40,
    ),
    item(
      'century',
      'Ride a hundred miles in a day',
      'Costs nothing and takes longer to be ready for than anything here.',
      0,
      60,
    ),
    item(
      'camino',
      'Cycle the Camino',
      'Two weeks and eight hundred kilometres from the French border.',
      1400,
      110,
    ),
    item(
      'northern-lights',
      'See the northern lights',
      'Tromsø in February. Three nights to give the sky a chance.',
      2200,
      90,
    ),
    item(
      'allotment',
      'Take on an allotment',
      'The waiting list, the deposit, and a year of rent.',
      120,
      30,
    ),
    item(
      'grown-meal',
      'Eat a meal we grew entirely',
      'Every component off the plot. No cost, one season of patience.',
      0,
      50,
    ),
    item(
      'workshop',
      'A workshop at the end of the garden',
      'Insulated, wired, and big enough for two people to work in at once.',
      3500,
      80,
    ),
    item(
      'rings',
      "Make each other's rings",
      'Which needs the bench, and the skills off the jewellery tree.',
      400,
      100,
    ),
  ],
  edges: [
    { from: 'dive-course', to: 'dive-advanced' },
    // The reef converges three ways: the certification, the documents and the
    // money. This is the edge set the allocator reads to decide funding order.
    { from: 'dive-advanced', to: 'reef' },
    { from: 'passports', to: 'reef' },
    { from: 'travel-fund', to: 'reef' },
    { from: 'bikes', to: 'century' },
    // Fitness and paperwork, neither of which the other substitutes for.
    { from: 'century', to: 'camino' },
    { from: 'passports', to: 'camino' },
    { from: 'passports', to: 'northern-lights' },
    { from: 'travel-fund', to: 'northern-lights' },
    { from: 'allotment', to: 'grown-meal' },
    { from: 'workshop', to: 'rings' },
  ],
}

export const BUCKET_TEMPLATES: TreeBlueprint[] = [SHARED_LIFE_TEMPLATE]
