import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";

export type DocxJournalRow = {
  tanggalLabel: string;
  statusLabel: string;
  kegiatan: string;
  catatan: string;
  imageUrl: string | null;
};

export type DocxMemberStat = {
  name: string;
  hadir: number;
  izin: number;
  sakit: number;
  libur: number;
};

export type ExportDocxPayload = {
  fileName: string;
  periodLabel: string;
  memberNames: string[];
  tempatPkl: string;
  asalSekolah: string;
  stats: {
    total: number;
    hadir: number;
    izin: number;
    sakit: number;
    libur: number;
  };
  memberStats: DocxMemberStat[];
  rows: DocxJournalRow[];
  includeImages: boolean;
};

const FONT_FAMILY = "Times New Roman";
const PAGE_WIDTH_DXA = 11906; // A4 width
const PAGE_HEIGHT_DXA = 16838; // A4 height
const MARGIN_DXA = 850; // ~1.5 cm
const CONTENT_WIDTH_DXA = PAGE_WIDTH_DXA - MARGIN_DXA * 2; // 10206

const SOLID_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: "000000",
};

const CELL_BORDERS = {
  top: SOLID_BORDER,
  bottom: SOLID_BORDER,
  left: SOLID_BORDER,
  right: SOLID_BORDER,
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

function makeParagraphsFromMultiline(
  text: string,
  options?: {
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    size?: number;
  }
): Paragraph[] {
  const lines = (text || "-").split(/\r?\n/);
  return lines.map(
    (line) =>
      new Paragraph({
        alignment: options?.alignment ?? AlignmentType.LEFT,
        spacing: { before: 20, after: 20 },
        children: [
          new TextRun({
            text: line,
            font: FONT_FAMILY,
            size: options?.size ?? 20, // 10pt
            bold: options?.bold ?? false,
          }),
        ],
      })
  );
}

function makeHeaderCell(text: string, widthDxa: number, align: (typeof AlignmentType)[keyof typeof AlignmentType]) {
  return new TableCell({
    width: { size: widthDxa, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
    borders: CELL_BORDERS,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment: align,
        children: [
          new TextRun({
            text,
            font: FONT_FAMILY,
            size: 20,
            bold: true,
          }),
        ],
      }),
    ],
  });
}

async function fetchImageBytes(url: string): Promise<{ data: Uint8Array; type: "png" | "jpg" | "gif" } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    const buffer = await res.arrayBuffer();
    let type: "png" | "jpg" | "gif" = "jpg";
    if (contentType.includes("png")) type = "png";
    else if (contentType.includes("gif")) type = "gif";
    return { data: new Uint8Array(buffer), type };
  } catch {
    return null;
  }
}

export async function generateAndDownloadDocx(payload: ExportDocxPayload): Promise<void> {
  const {
    fileName,
    periodLabel,
    memberNames,
    tempatPkl,
    asalSekolah,
    stats,
    memberStats,
    rows,
    includeImages,
  } = payload;

  const titleParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 60 },
    children: [
      new TextRun({
        text: "LAPORAN REKAPITULASI JURNAL PRAKTIK KERJA LAPANGAN (PKL)",
        font: FONT_FAMILY,
        size: 24, // 12pt
        bold: true,
      }),
    ],
  });

  const periodParagraph = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 180 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: "000000" },
    },
    children: [
      new TextRun({
        text: `Periode: ${periodLabel}`,
        font: FONT_FAMILY,
        size: 21, // 10.5pt
        color: "334155",
      }),
    ],
  });

  // Identity box (2 columns)
  const leftIdParagraphs: Paragraph[] = memberNames.map(
    (name, idx) =>
      new Paragraph({
        spacing: { before: 20, after: 20 },
        children: [
          new TextRun({
            text: idx === 0 ? "Nama Tim   : " : "                    ",
            font: FONT_FAMILY,
            size: 20,
            bold: idx === 0,
          }),
          new TextRun({
            text: memberNames.length > 1 ? `${idx + 1}. ${name}` : name,
            font: FONT_FAMILY,
            size: 20,
          }),
        ],
      })
  );

  const rightIdParagraphs: Paragraph[] = [
    new Paragraph({
      spacing: { before: 20, after: 20 },
      children: [
        new TextRun({ text: "Tempat PKL  : ", font: FONT_FAMILY, size: 20, bold: true }),
        new TextRun({ text: tempatPkl.trim() || "-", font: FONT_FAMILY, size: 20 }),
      ],
    }),
    new Paragraph({
      spacing: { before: 20, after: 20 },
      children: [
        new TextRun({ text: "Asal Sekolah : ", font: FONT_FAMILY, size: 20, bold: true }),
        new TextRun({ text: asalSekolah, font: FONT_FAMILY, size: 20 }),
      ],
    }),
  ];

  const identityTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: Math.round(CONTENT_WIDTH_DXA * 0.53), type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: "F8FAFC" },
            borders: {
              top: SOLID_BORDER,
              bottom: SOLID_BORDER,
              left: SOLID_BORDER,
              right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
            },
            margins: { top: 100, bottom: 100, left: 140, right: 80 },
            children: leftIdParagraphs,
          }),
          new TableCell({
            width: { size: Math.round(CONTENT_WIDTH_DXA * 0.47), type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: "F8FAFC" },
            borders: {
              top: SOLID_BORDER,
              bottom: SOLID_BORDER,
              left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
              right: SOLID_BORDER,
            },
            margins: { top: 100, bottom: 100, left: 80, right: 140 },
            children: rightIdParagraphs,
          }),
        ],
      }),
    ],
  });

  // Summary section
  const summaryBlocks: Array<Paragraph | Table> = [];
  if (memberStats.length > 1) {
    summaryBlocks.push(
      new Table({
        width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: Math.round(CONTENT_WIDTH_DXA * 0.5), type: WidthType.DXA },
                borders: NO_BORDERS,
                margins: { top: 140, bottom: 60, left: 0, right: 0 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: "Ringkasan Kehadiran", font: FONT_FAMILY, size: 20, bold: true }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: Math.round(CONTENT_WIDTH_DXA * 0.5), type: WidthType.DXA },
                borders: NO_BORDERS,
                margins: { top: 140, bottom: 60, left: 0, right: 0 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({ text: "Total Catatan: ", font: FONT_FAMILY, size: 20 }),
                      new TextRun({ text: `${stats.total} hari`, font: FONT_FAMILY, size: 20, bold: true }),
                      ...(stats.libur > 0
                        ? [new TextRun({ text: ` (termasuk ${stats.libur} hari libur)`, font: FONT_FAMILY, size: 20 })]
                        : []),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    const colNameW = 4606;
    const colStatW = 1050;
    const colPctW = 1400;

    summaryBlocks.push(
      new Table({
        width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            tableHeader: true,
            children: [
              makeHeaderCell("Nama Anggota Tim", colNameW, AlignmentType.LEFT),
              makeHeaderCell("Hadir", colStatW, AlignmentType.CENTER),
              makeHeaderCell("Izin", colStatW, AlignmentType.CENTER),
              makeHeaderCell("Sakit", colStatW, AlignmentType.CENTER),
              makeHeaderCell("Libur", colStatW, AlignmentType.CENTER),
              makeHeaderCell("Kehadiran", colPctW, AlignmentType.CENTER),
            ],
          }),
          ...memberStats.map((m) => {
            const activeWorkDays = m.hadir + m.izin + m.sakit;
            const pct = activeWorkDays > 0 ? Math.round((m.hadir / activeWorkDays) * 100) : 0;
            return new TableRow({
              children: [
                new TableCell({
                  width: { size: colNameW, type: WidthType.DXA },
                  borders: CELL_BORDERS,
                  margins: { top: 70, bottom: 70, left: 100, right: 100 },
                  children: makeParagraphsFromMultiline(m.name),
                }),
                ...[m.hadir, m.izin, m.sakit, m.libur].map(
                  (val) =>
                    new TableCell({
                      width: { size: colStatW, type: WidthType.DXA },
                      borders: CELL_BORDERS,
                      margins: { top: 70, bottom: 70, left: 80, right: 80 },
                      children: makeParagraphsFromMultiline(String(val), { alignment: AlignmentType.CENTER }),
                    })
                ),
                new TableCell({
                  width: { size: colPctW, type: WidthType.DXA },
                  borders: CELL_BORDERS,
                  margins: { top: 70, bottom: 70, left: 80, right: 80 },
                  children: makeParagraphsFromMultiline(`${pct}%`, {
                    alignment: AlignmentType.CENTER,
                    bold: true,
                  }),
                }),
              ],
            });
          }),
        ],
      })
    );
  } else {
    const boxW = Math.floor(CONTENT_WIDTH_DXA / 5);
    const items = [
      { label: "Total Catatan", val: `${stats.total} hari`, fill: "F8FAFC" },
      { label: "Hadir", val: String(stats.hadir), fill: "ECFDF5" },
      { label: "Izin", val: String(stats.izin), fill: "FFFBEB" },
      { label: "Sakit", val: String(stats.sakit), fill: "F0F9FF" },
      { label: "Libur", val: String(stats.libur), fill: "F8FAFC" },
    ];
    summaryBlocks.push(
      new Paragraph({ spacing: { before: 120, after: 0 }, children: [] }),
      new Table({
        width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            children: items.map(
              (it) =>
                new TableCell({
                  width: { size: boxW, type: WidthType.DXA },
                  shading: { type: ShadingType.CLEAR, fill: it.fill },
                  borders: CELL_BORDERS,
                  margins: { top: 80, bottom: 80, left: 80, right: 80 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: it.label, font: FONT_FAMILY, size: 18, bold: true })],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: it.val, font: FONT_FAMILY, size: 22, bold: true })],
                    }),
                  ],
                })
            ),
          }),
        ],
      })
    );
  }

  // Main Journal Table
  const colNoW = 550;
  const colDateW = 1750;
  const colStatusW = 1250;
  const colImageW = includeImages ? 1200 : 0;
  const colNoteW = includeImages ? 1950 : 2250;
  const colActivityW = CONTENT_WIDTH_DXA - colNoW - colDateW - colStatusW - colNoteW - colImageW;

  const fetchedImages = includeImages
    ? await Promise.all(
        rows.map((r) => (r.imageUrl ? fetchImageBytes(r.imageUrl) : Promise.resolve(null)))
      )
    : [];

  const journalRows: TableRow[] =
    rows.length > 0
      ? rows.map((r, idx) => {
          const cells: TableCell[] = [
            new TableCell({
              width: { size: colNoW, type: WidthType.DXA },
              borders: CELL_BORDERS,
              margins: { top: 70, bottom: 70, left: 60, right: 60 },
              children: makeParagraphsFromMultiline(String(idx + 1), { alignment: AlignmentType.CENTER }),
            }),
            new TableCell({
              width: { size: colDateW, type: WidthType.DXA },
              borders: CELL_BORDERS,
              margins: { top: 70, bottom: 70, left: 90, right: 90 },
              children: makeParagraphsFromMultiline(r.tanggalLabel),
            }),
            new TableCell({
              width: { size: colStatusW, type: WidthType.DXA },
              borders: CELL_BORDERS,
              margins: { top: 70, bottom: 70, left: 70, right: 70 },
              children: makeParagraphsFromMultiline(r.statusLabel, { alignment: AlignmentType.CENTER }),
            }),
            new TableCell({
              width: { size: colActivityW, type: WidthType.DXA },
              borders: CELL_BORDERS,
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: makeParagraphsFromMultiline(r.kegiatan),
            }),
            new TableCell({
              width: { size: colNoteW, type: WidthType.DXA },
              borders: CELL_BORDERS,
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              children: makeParagraphsFromMultiline(r.catatan || "-"),
            }),
          ];

          if (includeImages) {
            const img = fetchedImages[idx];
            cells.push(
              new TableCell({
                width: { size: colImageW, type: WidthType.DXA },
                borders: CELL_BORDERS,
                margins: { top: 70, bottom: 70, left: 60, right: 60 },
                children: [
                  img
                    ? new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new ImageRun({
                            data: img.data,
                            type: img.type,
                            transformation: { width: 56, height: 56 },
                          }),
                        ],
                      })
                    : new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: "-", font: FONT_FAMILY, size: 20 })],
                      }),
                ],
              })
            );
          }

          return new TableRow({ cantSplit: true, children: cells });
        })
      : [
          new TableRow({
            children: [
              new TableCell({
                columnSpan: includeImages ? 6 : 5,
                borders: CELL_BORDERS,
                margins: { top: 180, bottom: 180, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: "Tidak ada data jurnal pada rentang tanggal yang dipilih.",
                        font: FONT_FAMILY,
                        size: 20,
                        italics: true,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ];

  const mainTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeHeaderCell("No", colNoW, AlignmentType.CENTER),
          makeHeaderCell("Hari / Tanggal", colDateW, AlignmentType.LEFT),
          makeHeaderCell("Status", colStatusW, AlignmentType.CENTER),
          makeHeaderCell("Uraian Kegiatan", colActivityW, AlignmentType.LEFT),
          makeHeaderCell("Catatan / Kendala", colNoteW, AlignmentType.LEFT),
          ...(includeImages ? [makeHeaderCell("Lampiran", colImageW, AlignmentType.CENTER)] : []),
        ],
      }),
      ...journalRows,
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGE_WIDTH_DXA, height: PAGE_HEIGHT_DXA },
            margin: {
              top: MARGIN_DXA,
              bottom: MARGIN_DXA,
              left: MARGIN_DXA,
              right: MARGIN_DXA,
            },
          },
        },
        children: [
          titleParagraph,
          periodParagraph,
          identityTable,
          ...summaryBlocks,
          new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
          mainTable,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".docx") ? fileName : `${fileName}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
