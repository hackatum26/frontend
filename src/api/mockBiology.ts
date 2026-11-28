/**
 * Hardcoded mockup for the pitch demo: a STEM root over Computer Science and a new Biology branch, with the
 * Human Genomics lecture and Medicine › AI in Medicine, connected into the Machine Learning tree.
 * Source brief: data-processing/docs/mockup-aim-human-genomics.md.
 *
 * Applied to the generated map data at load time (see client.ts), so the generated JSON stays untouched.
 */
import type { MapData, RawBox, Related } from './types'

export const STEM_ROOT = 'stem'
const BIO_ROOT = 'bio'

// ───────── boxes ─────────
type Spec = [id: string, label: string, type: string, body: string, children?: Spec[]]

const HG: Spec = ['hg', 'Human Genomics', 'Lecture · 7 lectures, slides only',
  'How the human genome was mapped, sequenced and assembled, how we find variation in it, and how sequences are compared.', [
  ['hg_found', 'Foundations', 'Topic', 'From genes and inheritance to disease genes and cancer.', [
    ['hg_gxe', 'Genotype × Environment → Phenotype', 'Concept', 'Phenotype as the product of genotype and environment; the **omics** approach: measure everything at once.'],
    ['hg_map', 'Genetic Mapping', 'Method', 'Mendelian inheritance, **linkage** between loci, RFLP markers.'],
    ['hg_poscl', 'Positional Cloning of Disease Genes', 'Method', 'Find a disease gene from its position on the genetic map, without knowing its function first.'],
    ['hg_cancer', 'Cancer as a Disease of the Genome', 'Concept', 'Tumours are driven by somatic mutations; cancer genomes are sequenced to find them.'],
  ]],
  ['hg_hgp', 'Human Genome Project', 'Topic', 'The project that produced the first human reference genome, and what came after.', [
    ['hg_phys', 'Physical Mapping', 'Method', 'Ordered clone libraries (YAC/BAC clones) and ESTs as landmarks.'],
    ['hg_race', 'Public vs Private Race', 'History', 'The public HGP against Celera\'s whole-genome shotgun.'],
    ['hg_open', 'Open Science', 'Concept', 'The **Bermuda principles**: sequence data released within 24 hours.'],
    ['hg_t2t', 'Complete Genome', 'Result', 'Telomere-to-telomere (T2T) assembly with long reads; haplotype phasing.'],
    ['hg_pan', 'Human Pangenome', 'Concept', 'A **graph-based reference** built from many genomes instead of one linear reference.'],
  ]],
  ['hg_seq', 'Sequencing Technologies', 'Topic', 'How DNA is read, from Sanger to long reads.', [
    ['hg_sanger', 'Sanger Sequencing', 'Method', 'Chain-termination sequencing; the technology of the original HGP.'],
    ['hg_illumina', 'Illumina / Short-read NGS', 'Method', 'Library prep, sequencing by synthesis, paired-end reads, indexing (multiplexing samples).'],
    ['hg_othersr', 'Other Short-read Platforms', 'Method', 'Ion Torrent, MGI, Element, Ultima: same task, different chemistry and error profiles.'],
    ['hg_linked', 'Long-range from Short Reads', 'Method', 'Linked reads and Hi-C recover long-range information from short reads.'],
    ['hg_long', 'Long-read Sequencing', 'Method', 'PacBio HiFi and Oxford Nanopore; nanopore also reads **methylation** directly.'],
    ['hg_phred', 'Base Quality & Formats', 'Concept', 'The **Phred score** $Q=-10\\log_{10}P(\\text{error})$; reads stored as FASTQ.'],
  ]],
  ['hg_asm', 'Genome Assembly', 'Topic', 'Reconstructing a genome from many short pieces.', [
    ['hg_shotgun', 'Shotgun Sequencing', 'Method', 'Break the genome into random fragments, sequence them, reassemble.'],
    ['hg_cov', 'Coverage', 'Concept', 'How often each base is read: the **Poisson model** (Lander–Waterman).'],
    ['hg_n50', 'Assembly Quality', 'Concept', 'Contiguity measured by **N50**.'],
    ['hg_repeat', 'Repeat Problem', 'Concept', 'Transposons and segmental duplications longer than a read make assembly ambiguous.'],
    ['hg_algo', 'Assembly Algorithms', 'Method', 'Overlap–layout–consensus and **de Bruijn graphs**.'],
  ]],
  ['hg_var', 'Resequencing & Variation', 'Topic', 'Comparing new genomes against the reference to find variation.', [
    ['hg_denovo', 'De novo vs Resequencing', 'Concept', 'Assemble from scratch, or map reads to an existing reference.'],
    ['hg_call', 'Variant Calling', 'Method', 'Find variants from mapped reads (GATK), evaluated against benchmark genomes.'],
    ['hg_wgs', 'Whole Genome vs Exome', 'Concept', 'Sequence everything, or only the protein-coding part.'],
    ['hg_gvar', 'Human Genetic Variation', 'Concept', 'SNVs, indels and structural variants.'],
    ['hg_cohort', 'Population Cohorts', 'Data', '1000 Genomes, cancer genomes, **UK Biobank**, All of Us.'],
    ['hg_sc', 'Single-cell & Cell Atlases', 'Data', 'Sequencing single cells; the Human Cell Atlas.'],
    ['hg_ethics', 'Genomic Data Ethics', 'Concept', 'Consent, ownership and re-identification of genomic data.'],
    ['hg_beyond', 'Genomes Beyond Humans', 'Data', 'Vertebrate Genomes Project, Earth BioGenome Project.'],
  ]],
  ['hg_sa', 'Sequence Analysis', 'Topic', 'Comparing sequences and mapping reads.', [
    ['hg_homol', 'Homology', 'Concept', 'Orthologs (split by speciation) and paralogs (split by duplication).'],
    ['hg_align', 'Pairwise Alignment', 'Method', 'Needleman–Wunsch (global) and Smith–Waterman (local) by **dynamic programming**.'],
    ['hg_blosum', 'Scoring Matrices', 'Concept', 'Log-odds substitution scores such as **BLOSUM62**.'],
    ['hg_blast', 'BLAST', 'Method', 'Fast heuristic database search: seed, extend, score.'],
    ['hg_readmap', 'Read Mapping', 'Method', 'Align millions of reads to a reference: hash tables, suffix arrays, FM index, STAR.'],
    ['hg_sam', 'Alignment Formats', 'Format', 'SAM/BAM for alignments, VCF for variants.'],
  ]],
]]

const MED: Spec = ['med', 'Medicine', 'Topic', 'The medical domain.', [
  ['aimed', 'AI in Medicine', 'Application area',
    'Medical topics of the AI in Medicine course that are about the domain, not a method. Its methods live in the Machine Learning tree (boxes tagged **AI in Medicine**).', [
    ['aim_data', 'Medical Data & Imaging', 'AI in Medicine · VL 1', 'Imaging modalities (X-ray, CT, MRI, PET), signals (EEG, ECG), datasets (MIMIC, **UK Biobank**).'],
    ['aim_cases', 'Clinical Case Studies', 'AI in Medicine · VL 2, 3', 'Chest X-ray (CheXNet), mammography, brain age estimation.'],
    ['aim_seg', 'Medical Image Segmentation', 'AI in Medicine · VL 4', 'Challenges (noise, partial volume, artefacts); ground truth vs gold standard.'],
    ['aim_reg', 'Image Registration', 'AI in Medicine · VL 5', 'Transformations, similarity measures (mutual information), multi-atlas, VoxelMorph.'],
    ['aim_neuro', 'Neuroimaging', 'AI in Medicine · VL 10', 'Neuroradiology, anomaly detection, multimodal integration (history, labs, imaging).'],
    ['aim_path', 'Computational Pathology', 'AI in Medicine · VL 13', 'Digital pathology, multiple instance learning, pathology foundation models.'],
  ]],
]]

const BIO: Spec = ['bio', 'Biology', 'Field', 'The life sciences: genomics and medicine.', [HG, MED]]
/** The one root over every field: Computer Science (from the generated data) and Biology. */
const STEM: Spec = ['stem', 'STEM', 'Science, technology, engineering and mathematics', 'Every field on the map.', [BIO]]

/** The Human Genomics lecture as a course (its coverage dot and material blocks). */
const HG_COURSE = { id: 'hg', title: 'Human Genomics', short: 'HG' }

/** Course material of a mockup box: Human Genomics slides, or the AI in Medicine lectures named in its type. */
function material(id: string, type: string): RawBox['courses'] {
  if (id.startsWith('hg_')) {
    return { hg: { items: [{ t: 'slides', md: 'Human Genomics lecture slides' }], topics: [] } }
  }
  const vl = /VL ([\d, ]+)$/.exec(type)?.[1]
  if (id.startsWith('aim_') && vl) {
    return { aim: { items: vl.split(', ').map((no) => ({ t: 'slides' as const, md: `AI in Medicine, VL ${no.padStart(2, '0')}` })), topics: [] } }
  }
  return {}
}

function flatten(s: Spec, parent: string | null, out: RawBox[]): RawBox[] {
  const [id, label, type, body, children = []] = s
  out.push({
    id, label, parent, group: id === STEM_ROOT ? 'root' : BIO_ROOT, kind: children.length ? 'category' : 'method', view: 'tree', type,
    uses: [], tags: {}, body, sections: [], courses: children.length ? {} : material(id, type),
  })
  for (const c of children) flatten(c, id, out)
  return out
}

/** Concept groups the brief treats as main topics of the ML tree: drawn in the map under Machine Learning. */
const INTO_TREE = ['paradigms', 'training', 'trust']

// ───────── connections ─────────
const S = (from: string, to: string, label: string): Related => ({ from, to, label, kind: 'solid' })
const D = (from: string, to: string, label: string): Related => ({ from, to, label, kind: 'suggested' })
const I = (from: string, to: string, label = ''): Related => ({ from, to, label, kind: 'internal' })

const LINKS: Related[] = [
  // 2b: AI in Medicine → Machine Learning
  S('aim_seg', 'unet', 'nnU-Net'), S('aim_seg', 'fcn', 'dense prediction'), S('aim_seg', 'rf', 'RF segmentation'), S('aim_seg', 'vit', 'ViT segmentation'),
  S('aim_reg', 'unet', 'VoxelMorph'), S('aim_reg', 'gd', 'optimise the deformation'),
  S('aim_cases', 'resnet', 'CheXNet, brain age'), S('aim_cases', 'cnn', 'image classifiers'), S('aim_cases', 'xai', 'Grad-CAM'),
  S('aim_neuro', 'unsup', 'anomaly detection'), S('aim_neuro', 'ae', 'AE anomaly detection'), S('aim_neuro', 'vae', 'VAE anomaly detection'), S('aim_neuro', 'gan', 'GAN anomaly detection'),
  S('aim_path', 'selfsup', 'pathology foundation models'), S('aim_path', 'cnn', 'tile classifiers'),
  S('aim_data', 'eval', 'splits, ROC/AUC'), S('aim_data', 'fair', 'dataset bias'), S('aim_data', 'privacy', 'patient privacy'),

  // 4a: Human Genomics → AI in Medicine
  S('hg_cohort', 'aim_data', 'UK Biobank: brain scans and genomes of the same people'),
  D('hg_readmap', 'aim_reg', 'align to a reference: reference genome ↔ atlas'),
  D('hg_pan', 'aim_reg', 'many references instead of one: pangenome ↔ multi-atlas'),
  D('hg_blosum', 'aim_reg', 'a "good match": log-odds scores ↔ mutual information'),
  D('hg_cancer', 'aim_path', 'same tumours imaged (H&E) and sequenced: predict mutations from tissue'),
  D('hg_gxe', 'aim_neuro', 'genome as one more modality: personalised medicine'),

  // 4b: Human Genomics → ML boxes with AI in Medicine material
  D('hg_ethics', 'privacy', 'genomes are re-identifiable: federated analysis, differential privacy'),
  D('hg_pan', 'fair', 'one Eurocentric reference genome ↔ dataset bias'),
  D('hg_cohort', 'fair', 'diverse cohorts against dataset bias'),
  D('hg_gvar', 'unsup', 'deviations from a reference norm: anomaly detection'),
  D('hg_call', 'eval', 'truth sets: gold standard ↔ benchmark genomes, precision/recall'),
  D('hg_phred', 'uncert', 'a Phred score is a calibrated per-call error probability'),
  D('hg_othersr', 'transfer', 'platform and batch effects ↔ scanner and site shift'),
  D('hg_long', 'lstm', 'nanopore base calling with neural sequence models'),
  D('hg_sc', 'pca', 'dimensionality reduction of cell profiles'),
  D('hg_sc', 'selfsup', 'foundation models on millions of unlabelled cells'),
  D('hg_homol', 'bert', 'masked modelling on sequences: protein LMs learn homology'),
  D('hg_align', 'mae', 'masked sequence modelling'),

  // 4c: Human Genomics → other ML boxes
  D('hg_align', 'hmm', 'dynamic programming: Needleman–Wunsch ↔ Viterbi'),
  S('hg_cov', 'dist', 'Poisson model of coverage'),

  // 4d: inside Human Genomics
  I('hg_map', 'hg_poscl'), I('hg_phys', 'hg_shotgun'), I('hg_shotgun', 'hg_cov'),
  I('hg_long', 'hg_repeat', 'spans repeats'), I('hg_linked', 'hg_repeat', 'spans repeats'), I('hg_long', 'hg_t2t', 'T2T'),
  I('hg_pan', 'hg_algo', 'graph reference'), I('hg_readmap', 'hg_call'), I('hg_call', 'hg_sam', 'VCF'),
  I('hg_blast', 'hg_blosum'), I('hg_cancer', 'hg_cohort', 'cancer genomes'),
]

/** AI in Medicine lecture number → the Medicine boxes it covers (the lecture filter). */
const AIM_LECTURES: Record<string, string[]> = {
  '1': ['aim_data', 'aimed'], '2': ['aim_cases'], '3': ['aim_cases'], '4': ['aim_seg'], '5': ['aim_reg'],
  '10': ['aim_neuro'], '13': ['aim_path'],
}

/** The Human Genomics lectures: titles only, for the Lectures overview (no slides or entries). */
const HG_LECTURES = [
  'Intro, History & Genetic Mapping',
  'Mapping & Sequencing, HGP Finish',
  'Completed Genomes & Coverage',
  'Illumina Sequencing',
  'Other NGS & Long-read Sequencing',
  'De Novo Assembly & Resequencing',
  'Sequence Analysis',
].map((title, i) => ({
  course: HG_COURSE.id, no: String(i + 1), title, file: null, boxes: [], links: [], sections: [], entries: [],
}))

export function addBiologyMockup(data: MapData): MapData {
  if (data.nodes.some((n) => n.id === BIO_ROOT)) return data
  const ids = new Set(data.nodes.map((n) => n.id))
  const mlId = ids.has('ml') ? 'ml' : null
  const nodes = data.nodes.map((n) => {
    let out = n
    if (!n.parent && n.view === 'tree') out = { ...out, parent: STEM_ROOT } // Computer Science
    if (mlId && INTO_TREE.includes(n.id)) out = { ...out, parent: mlId }
    if (mlId && n.parent && INTO_TREE.includes(n.parent)) out = { ...out, view: 'tree' }
    if (mlId && INTO_TREE.includes(n.id)) out = { ...out, view: 'tree' }
    return out
  })
  const stem = flatten(STEM, null, []).map((b) => (b.id === BIO_ROOT ? { ...b, tone: 3 } : b)) // Biology: green (--t3)
  for (const b of stem) ids.add(b.id)
  return {
    ...data,
    nodes: [...stem.slice(0, 1), ...nodes, ...stem.slice(1)], // STEM first: the first root is the map's home
    courses: [...(data.courses ?? []), HG_COURSE],
    related: [...(data.related ?? []), ...LINKS.filter((r) => ids.has(r.from) && ids.has(r.to))],
    lectures: [
      ...(data.lectures ?? []).map((l) =>
        l.course === 'aim' && AIM_LECTURES[l.no] ? { ...l, boxes: [...l.boxes, ...AIM_LECTURES[l.no]!] } : l),
      ...HG_LECTURES,
    ],
  }
}
