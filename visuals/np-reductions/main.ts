import { graph, stage } from "../../lib/viz";

// Map of NP-complete problems linked by reductions, rooted at Satisfiability (an arrow A -> B means
// the reduction chain runs from A to B, as in the reference diagram). Static; every box links to
// its Wikipedia article in a new tab.
const s = stage(document.getElementById("app")!, 1060, 700);

const wiki = (page: string) => `https://en.wikipedia.org/wiki/${page}`;
// positions follow the reference layout: x' = 1.2x, y' = 40 + 1.4y
const at = (x: number, y: number) => ({ x: x * 1.2, y: 40 + y * 1.4 });

graph(s, {
  nodes: [
    { id: "sat", ...at(421, 239), label: "SATISFIABILITY", href: wiki("Boolean_satisfiability_problem"), root: true },
    { id: "color", ...at(303, 172), label: "COLORING", href: wiki("Graph_coloring") },
    { id: "maxcut", ...at(252, 104), label: "MAX CUT", href: wiki("Maximum_cut") },
    { id: "knap", ...at(387, 104), label: "KNAPSACK", href: wiki("Knapsack_problem") },
    { id: "mine", ...at(421, 54), label: "MINESWEEPER", href: wiki("Minesweeper_(video_game)") },
    { id: "job", ...at(134, 138), label: "JOB SCHEDULING", href: wiki("Job-shop_scheduling") },
    { id: "kmeans", ...at(169, 206), label: "k-MEANS", href: wiki("K-means_clustering") },
    { id: "tsp", ...at(470, 150), label: "TRAVELLING SALESMAN", href: wiki("Travelling_salesman_problem") },
    { id: "vrp", ...at(680, 88), label: "VEHICLE ROUTING", href: wiki("Vehicle_routing_problem") },
    { id: "protein", ...at(735, 172), label: "PROTEIN FOLDING", href: wiki("Protein_folding") },
    { id: "flow", ...at(735, 222), label: "MULTI-COMMODITY FLOW", href: wiki("Multi-commodity_flow_problem") },
    { id: "tetris", ...at(690, 272), label: "TETRIS", href: wiki("Tetris") },
    { id: "candy", ...at(705, 345), label: "CANDYCRUSH", href: wiki("Candy_Crush_Saga") },
    { id: "nn", ...at(185, 256), label: "TRAINING NEURAL NETS", href: wiki("Neural_network_(machine_learning)") },
    { id: "ip", ...at(320, 306), label: "INTEGER PROGRAMMING", href: wiki("Integer_programming") },
    { id: "clique", ...at(488, 340), label: "MAX CLIQUE", href: wiki("Clique_problem") },
    { id: "vc", ...at(262, 364), label: "VERTEX COVER", href: wiki("Vertex_cover") },
    { id: "svm", ...at(488, 407), label: "TRAINING SVM", href: wiki("Support_vector_machine") },
    { id: "msa", ...at(190, 430), label: "MULTIPLE SEQUENCE ALIGNMENT", href: wiki("Multiple_sequence_alignment") },
  ],
  edges: [
    ["sat", "color"], ["sat", "tsp"], ["sat", "nn"], ["sat", "ip"], ["sat", "clique"],
    ["sat", "protein"], ["sat", "flow"], ["sat", "tetris"], ["sat", "candy"],
    ["color", "maxcut"], ["color", "knap"], ["color", "job"], ["color", "kmeans"],
    ["knap", "mine"], ["tsp", "vrp"],
    ["clique", "vc"], ["clique", "svm"], ["vc", "msa"],
  ],
});
