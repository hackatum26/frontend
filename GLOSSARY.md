# Lecture Graph

A teaching tool that turns a course's material into a navigable map of topics, so
that students can see how the ideas in a field connect instead of reading
documents front to back.

## The map

**Field**:
An area of study that one map covers, such as Machine Learning or Databases. It is
the single root Topic that a student starts from.
_Avoid_: Subject, domain, area, discipline

**Topic**:
One teachable idea somewhere in a Field, at any level of granularity — a broad
area such as Neural Networks or a single idea such as the Observer pattern. Every
Topic has its own page.
_Avoid_: Concept, node, entry, article, box

**Parent**:
The Topic that a Topic is a kind of, or a part of. Every Topic has exactly one,
except the Field, which has none.
_Avoid_: Category, group, family, cluster

**Relation**:
A link between two Topics that belong together without one being the other's
Parent, qualified as either strongly or weakly related.
_Avoid_: Edge, link, connection, association, cross-reference

## The material

**Course**:
A taught class with its own series of Lectures, such as Introduction to Deep
Learning. Several Courses can cover the same Field.
_Avoid_: Class, module, subject

**Lecture**:
One numbered session of a Course. It covers many Topics, and a Topic is covered
by many Lectures, possibly across different Courses.
_Avoid_: Session, unit, chapter

**Source**:
A document a Professor supplies as raw material for a Field — a slide deck, a
lecture script, lecture notes.
_Avoid_: Material, file, upload, document, asset

**Ingestion**:
Taking a Professor's Sources in and deriving the Topics and Relations of a Field
from them.
_Avoid_: Processing, analysis, parsing, import, indexing

## Roles

**Professor**:
The person who owns a Field and supplies its Sources. The only role that can
change what a Field contains.
_Avoid_: Teacher, lecturer, admin, instructor

**Student**:
A person who reads a Field's map and Topic pages. Cannot change them.
_Avoid_: User, learner, reader
