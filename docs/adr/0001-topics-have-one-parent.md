# Topics have exactly one parent

A Topic's containment (what it's a kind of, or a part of) is a single `parentId`,
not a set of parents — even though a real topic like Transactions genuinely
belongs under both Databases and Distributed Systems. We chose this because a
single-parent tree lays out as a legible, top-to-bottom map a student can scan,
while a general DAG of containment needs a much harder layout problem and reads
as a tangle at a few hundred nodes. Cross-cutting ties that don't fit the tree
are expressed as a `Relation` (strong/weak) instead, drawn as a dashed edge
rather than a solid containment edge.

This is hard to reverse once the backend's graph schema and the frontend's
layout code both assume a tree, so the choice is recorded here: a future
reader who wants multi-parent containment should know it was considered and
rejected for exactly this reason, not missed.
