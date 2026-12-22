---
id: cat-righting-reflex
summary: A cat can turn over in mid-air with nothing to push on by rotating its front and back halves separately. The reflex has limits, and falls still cause serious injuries.
coreIdea: Landing on the feet is not the same as landing safely.
tags:
  - righting reflex
  - balance
  - angular momentum
  - falls
metadata:
  system: Vestibular system and motor control
  function: Bringing head and body back to feet-down during a fall
  process:
    - The inner ear detects orientation
    - The head turns to the ground first
    - Front and back halves rotate in sequence
    - Legs extend and the back flexes to absorb impact
  normalRange:
    - In one study kittens had a mature reflex by about 33 days of age
  seekVetWhen:
    - See a vet at once after any fall from height, even if the cat walks
    - Fast or open-mouth breathing, bleeding from mouth or nose, unable to stand
    - Head tilt, circling or flickering eyes
relationships:
  cat-high-places:
    note: Why windows need protection
  cat-whiskers:
    note: Touch and balance are different systems
  角動量守恆 Conservation of Angular Momentum:
    label: Conservation of angular momentum
    note: The key to turning in mid-air
evidence:
  - claim: A cat needs no outside push to turn in mid-air; it rotates its front and back halves separately.
  - claim: The righting reflex depends mainly on the vestibular system of the inner ear.
    note: Vision contributes information but is not the only requirement.
  - claim: Cats have nine lives and survive any fall unharmed.
    note: Cats that fall from buildings often have fractures and chest trauma; see a vet at once even if they look fine.
---

# 30-Second Version {#thirty-seconds level=1}

## In one sentence

A cat treats its body as two halves and turns one, then the other, to end up feet down.

## The point to remember

> The reflex is not a shield. After a fall from height take the cat to a vet **at once**, even if it can walk.

Never drop a cat to test this.

# What You Can See {#everyday level=2}

## You may have seen

- A cat sliding off the sofa with its feet already down on landing.
- Slow-motion video in which the head turns first and the body follows.

## Why it happens

Turning takes time, and a fall from a table or cupboard is short:

| Height | Time to fall (ignoring air resistance) |
| --- | --- |
| 0.3 m | about 0.25 s |
| 1 m | about 0.45 s |
| 3 m | about 0.78 s |

A low fall may leave too little time to turn. A high one leaves enough time but hits harder.

# The Science {#science level=3}

## A move that seems to break physics

In the air there is nothing to push on, and **angular momentum is conserved**. If the cat starts without spin, the total is zero and stays zero. How can it turn?

Because a cat is **not a rigid body**. Its front and back halves can turn in different directions.

1. Front legs tuck in, lowering the front's moment of inertia; hind legs stretch out, raising the back's.
2. The front turns quickly through a large angle while the back turns only a little the other way.
3. Swap: front legs out, hind legs in.
4. The back turns through a large angle to catch up and the front turns back only a little.

```mermaid
flowchart TB
  S[Back down, no spin] --> A[① Front legs in, hind legs out]
  A --> B[The front turns a lot]
  B --> C[② Swap: front out, hind in]
  C --> D[The back turns a lot to catch up]
  D --> E[Feet down, total angular momentum still zero]
```

At each moment, roughly:

$$I_1\omega_1 + I_2\omega_2 = 0$$

$I$ is moment of inertia and $\omega$ angular velocity. The sum is zero, yet the final orientation has changed.

## How the cat knows which way is down

The **vestibular system** of the inner ear senses gravity and rotation and triggers a chain of reflexes. Vision adds information. The tail can help, but tailless cats right themselves too.

# Going Deeper {#research level=4}

## What studies found

- Kane and Scher (1969) modelled a cat as two cylinders joined by a bendable link and reproduced the turn. Real cats combine bending and twisting.
- Cremieux et al. (1984) followed kittens as they developed. The reflex was mature by about 33 days and rested mainly on the vestibular system.

## High-rise syndrome

| Study | Cases | Main results |
| --- | --- | --- |
| Whitney and Mehlhaff (1987) | 132 cats | About 90% had chest trauma; 37% needed emergency treatment |
| Vnuk et al. (2004) | 119 cases | 96.5% survived; 46.2% had limb fractures; worse injuries from the seventh storey up |

## Is "higher is safer" true?

The idea comes from early cases in which injuries stopped rising at some greater heights. The problem is **survivorship bias**: cats that die on the spot are never brought in and are missing from the data. Vnuk et al. found worse injuries from the seventh storey up. The conclusion is not justified.

## Exceptions and open questions

- The exact strategy varies with the individual and the starting position.
- Obesity, age or inner-ear disease may impair righting, but numbers are scarce.

# Further Reading {#further-reading level=5}

## Common myths

**"Cats always land on their feet."** They can fail when the fall is too short, when startled or when unwell.

**"Landing on the feet prevents injury."** The impact still travels to legs, chest and chin.

## What to do

Fit strong screens on windows and balconies. If a cat falls, move it as little as possible, put it in a firm-based carrier and go straight to a veterinary hospital. This is general education and does not replace a diagnosis.

## Further questions

- Why do cats keep going up? See [[cat-high-places|Why Cats Like High Places]].
