# DURF v0.19 → v0.20 todo

Sorted by how much work each item is for DurfSheets. Page numbers are v0.20.

## 1. Easy fixes — text and data only

### Traits (`localisation/en.json`, `trait_N_title` / `trait_N_description`)
- [x] Rename: Overkill → **Fell-handed** (trait_2), An Acquired Taste → **Unpalatable** (10),
      Monster Scholar → **Naturalist** (12), Deep Sleeper → **Sound Sleeper** (17),
      Quick Reflexes → **Nimble** (25), Rubber Bones → **Contortionist** (27), Well-traveled → **Worldly** (28),
      Geriatric → **Elderly** (52), Stutter → **Tongue-tied** (53)
- [x] "Overkill" also appears in the attack text (`encounter_hit_overkill`'s value; keep the key)
- [x] Replace every trait, boon and bane description with the new text (pp. 12–13). Most are rewording; these
      change the rule but are not enforced by the app, so text is all that's needed:
      Tinkerer (2 Supply), Diamond Skin (non-magical weapons), Demolitionist, Saint, Nature-friend, Inquisitor,
      Rough, Night-blind, Elderly, Tasty, Running Hot, Insomniac, Pugilist (d6 unarmed; players handle it
      themselves), Gifted (any level 0 spell, player's pick), Shieldbreaker (any target)
- [x] CLAUDE.md: update the "Deep Sleeper" and "Overkill" mentions in *Game rules encoded in the app*

### Conditions (`en.json`, condition descriptions)
- [x] Page reference "Hazards, p. 25" → **p. 27** (7 places)
- [x] On fire: "Spending its action for the Round" → "can take an action to put it out"
- [x] Blinded / Prone: new short wording

### Blunders (`en.json` `blunder_N`, numbered 0–35 in app order)
- [x] 56 (all nearby creatures, **direct** damage = WIL), 42 (1 LD, no darkness/never-rolled limits),
      64 (storm follows the caster), 22 (no longer permanent), 63 (refers to Elderly, p. 13)
- [x] Reword the rest: 11–16, 21, 23–26, 31–36, 41, 45, 52, 53, 55, 61, 65; footnote "1-in-6 chance to be permanent"

### Belongings (`JsonFiles/CharacterGenerator.json`, `PresetItems.json`, `en.json`)
- [x] STR 2 `wool_gambeson` → Gambeson; STR 6 → Heirloom plate armor
- [x] DEX 5 poison text: d6 HD drain unless STR save; DEX 6 → potion of invisibility
- [x] WIL 1 `slug_potion` → **salve of the slug**
- [x] WIL 3 `crystal_ball` → **pair of crystal orbs** (`crystal_orb_pair` already exists in the file, line 859)
- [x] WIL 6 `cone_shaped_hat` → robe and wizard hat
- [x] General 31 `dried_octo` → **Dehydrated battle octopus**. Built as an item with its stats in the
      description, not a pet: it's carried dried and owes its loyalty to none.
- [x] General 23 onyx monocle (darkvision), 24 Frolo's Travel Guide to The Outer Planes, 51 three bolts × 6 dmg,
      plus the reworded entries 11, 14, 16, 21, 22, 25, 32–34, 36, 41, 44–46, 53–55, 61, 65
- [x] Priest 3: add 10 GP; Priest 5: "tonic of healing"
- [x] Bard: `pet_cat` gets stats (HD 1, Skill 3, Scratch 2 dmg)
- [x] Check every weapon/armor slot size against the new "(N slots)" notes

### Items & spells
- [x] Spiked shield: price **20 → 50 GP**, description "deals 1 damage to the attacker".
      No flag and no reminder on hits; players apply the damage themselves.
- [x] Spells (`PresetSpells.json`): Rain of Snakes adds "Break on all rolls in the area";
      Stone Barrage hits everyone in the area; Greater Restoration "heals"; Mend "Broken"
- [x] Ring of Regeneration "each Round"; Pilgrim's Almsbox name
- [x] Optional: scribing takes **1 week** for both scrolls and spellbooks. DurfSheets doesn't mention the time
      anywhere (`write_down_spells_mod` / `write_scroll_mod` only give the gold); add it to the scribe text.

## 2. Small changes — a little code

- [x] **Max HD 9, retire on the 10th** (p. 21): `app.js:4060` (`HD >= 10` → 9) and `app.js:4964` (`HD >= 11` → 10)
- [x] **Blessed heals on a natural 20 only:** `app.js:8013` runs inside the crit branch (`d20 >= critThreshold`),
      so with Bold a 19 also heals Stress. Move the block out into its own `if (skillCheckD20result == 20)`
      (that variable is the raw d20, `app.js:7745`). Spell checks and opposed rolls use the same path, so
      "any natural 20" is covered by this. Wrong in v0.19 too.
- [x] **More-than-Gifted:** generator should put a **random** level 1 spell on the character
- [x] **Tongue-tied** (was Stutter): casting a scroll needs a spellcasting roll first, and a failure blunders.
      Needs a new trait trigger, checked in the scroll-cast path.

## 3. Larger changes

- [x] **Unconscious state** (p. 17)
  - [x] New character state **Unconscious**, next to Active / Away / Retired / Dead. Built without its own
        party list group: the card stays in place, greyed out with a bed icon, and still counts for light
        and rewards.
  - [x] Any Stress that doesn't fit no longer gets refused: the character is moved to Unconscious automatically
  - [x] Log message: "NAME has taken more stress than they can carry and has fallen unconscious."
  - [x] Pushing: drop the "no space" block (`push_no_space_error`); extra Stress → Unconscious
  - [x] Spellcasting: drop the full-backpack block (`spell_cast_blocked_backpack`); the cast goes through and
        the extra Stress → Unconscious
  - [x] Update `take_stress_explain` / `take_hard_stress_explain` ("if there is space for it")
  - [x] Leaving Unconscious is manual only for now: set the state back to Active from the state dropdown.
        No automatic wake-up.
- [x] **Two attributes at HD 3, 6 and 9** (p. 21): the level-up modal (`levelUpStatSelect`, `app.js:4095`)
      takes one stat. Needs a second pick at those levels, plus the log line and the "forgo HD" path.
- [x] **Spellbook quirks:** add a tick option "Roll a quirk" to the random spellbook prompt (the one shown when
      clicking a spellbook). When ticked, roll a d20 on the Spellbook Quirk table (p. 36) and add it to the
      book. Needs the 20 quirks in `en.json`.

## Later — bestiary import

- [x] **Importer script** in `tools/` that reads the bestiary pages (pp. 119–175) out of the PDF and writes
      `PresetEnemyList.json` entries plus their `en.json` names, so the data isn't typed in by hand.
      Run by hand like the other tools; document it in CLAUDE.md under *Tools*.
- [x] **Run the import:** 162 creatures (pp. 118–175). Spot-checked; proofread the rest with `--dump`
      against the book before committing.
- [x] Brings in the v0.20 monster changes from §5 (Basilisk, Beithir, Catoblepas, Cave angler, chaos toads)

## 4. Decided — no app change

- Feeble: subtract 2 from the **total** (2 + 4 = 6 → 4). Already how the app works (`death_die_mod`).
- Bold: crits on 19–20 apply to every check. Already how the app works.
- Gifted, Shieldbreaker, Pugilist: not enforced; description text only (§1).
- Disease (p. 107) and Prism Trap say "WIL below **0**", p. 20 says below **1** kills. The rules conflict; the app
  keeps stat < 1 = dead. Reported in §6.
- Calligraphist: error in the manual, to be fixed there later. Keep the app as it is (spellbook price).

## 5. Manual only — no app work needed

The app doesn't model these. Re-check if any of them get automated later.
- Falling 3d6 (no longer direct); trap on p. 76 the same
- Weather table (new Headwinds on 4, Calm 5–9, Tailwinds) and ship movement table
- Exhaustion/Hunger Stress naming; lockpicks; doors
- Supply examples and Uncommon item examples trimmed
- Torch-bearer wage 1 → 5 GP/day (the app doesn't charge wages); hireling Morale wording
- Level 1 spell d66 renumbering (the app doesn't use the numbers)
- Creature Upgrades, Converting OSR Monsters, and the changed existing monsters (Basilisk, Beithir, Catoblepas,
  Cave angler, chaos toads) — only matters once the bestiary is imported (see *Later*)
- Solo Tools, indexes, preface, Necrology

## 6. To report to the author (forms.gle/hZh7GPNZHBu6AfX56)

### Rules
- [x] p. 12 Calligraphist "Scribing **scrolls**" costs the same as the normal scroll price (p. 32); meant spellbooks?
- [x] p. 32 one week is stated for spellbooks only; scrolls should take a week too
- [x] p. 107 Disease and p. 50 Prism Trap "below 0" conflict with p. 20 "below 1, they die"

### Typos
- [x] p. 13 Night-blind "as if **its** Dark" → it's
- [x] p. 25 "1 **hexes**/Watch" → hex
- [x] p. 27 "Behaviour" vs table "Behavior"; p. 112 "flavour" vs p. 93 "flavor"
- [x] p. 36 quirk 8 "cast from.."; quirk 12 "bounding" → binding
- [x] p. 42 unnumbered stray "Magic Missile" text after Spark (hidden or leftover frame?)
- [x] p. 55 "Healing **Hands**" → Healing Hand
- [ ] p. 111 "Supress" → Suppress
- [ ] p. 112 "a **change** to be trapped" → chance; footnote "see next page" but Traps is on the same page
- [ ] p. 113 Restock table has no result for 6
- [ ] p. 150 Knight "attacking.."
- [ ] p. 159 Oculus "suceed"
- [ ] p. 190 index "repearing armor"
- [ ] p. 202 "(played Hedwig)" → played by
- [ ] p. 12 Professional Soldier missing a period (also in v0.19)
