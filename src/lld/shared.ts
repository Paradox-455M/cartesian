export const DIAGRAMS = {
  title: "Mermaid: class diagrams",
  url: "https://mermaid.js.org/syntax/classDiagram.html",
};

export const wiki = (page: string, title: string) => ({
  title: `Wikipedia: ${title}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
});

export const py = (module: string) => ({
  title: `Python docs: ${module}`,
  url: `https://docs.python.org/3/library/${module}.html`,
});
