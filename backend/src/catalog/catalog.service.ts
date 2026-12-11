import { prisma } from '../db';
import { badRequest, conflict, notFound } from '../errors';

export interface AddBookInput {
  title: string;
  author: string;
  isbn: string;
  inventoryNumbers: string[];
  description?: string;
  coverUrl?: string;
}

// US-1: eyni ISBN ikinci dəfə əlavə olunarsa, yeni kitab yaranmır, nüsxə sayı artır.
// Hər nüsxənin unikal inventar nömrəsi olur.
export async function addOrIncrementBook(input: AddBookInput) {
  if (!input.title || !input.author || !input.isbn) {
    throw badRequest('Başlıq, müəllif və ISBN məcburidir');
  }
  if (!input.inventoryNumbers || input.inventoryNumbers.length === 0) {
    throw badRequest('Ən azı bir nüsxənin inventar nömrəsi lazımdır');
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.book.findUnique({ where: { isbn: input.isbn } });

    const existingInventory = await tx.copy.findMany({
      where: { inventoryNumber: { in: input.inventoryNumbers } },
    });
    if (existingInventory.length > 0) {
      throw conflict(
        'DUPLICATE_INVENTORY_NUMBER',
        `İnventar nömrəsi artıq mövcuddur: ${existingInventory.map((c) => c.inventoryNumber).join(', ')}`,
      );
    }

    const book =
      existing ??
      (await tx.book.create({
        data: {
          title: input.title,
          author: input.author,
          isbn: input.isbn,
          description: input.description,
          coverUrl: input.coverUrl,
        },
      }));

    await tx.copy.createMany({
      data: input.inventoryNumbers.map((inventoryNumber) => ({
        inventoryNumber,
        bookId: book.id,
      })),
    });

    return tx.book.findUniqueOrThrow({
      where: { id: book.id },
      include: { copies: true },
    });
  });
}

// US-2: başlığa və ya müəllifə görə axtarış, nəticədə boş nüsxələrin sayı göstərilir.
export async function searchBooks(query?: string) {
  const books = await prisma.book.findMany({
    where: query
      ? {
          OR: [{ title: { contains: query } }, { author: { contains: query } }],
        }
      : undefined,
    include: { copies: true },
    orderBy: { title: 'asc' },
  });

  return books.map((book) => ({
    id: book.id,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    description: book.description,
    coverUrl: book.coverUrl,
    totalCopies: book.copies.length,
    availableCopies: book.copies.filter((c) => c.status === 'AVAILABLE').length,
  }));
}

// Kitabın detallı baxış səhifəsi üçün: təsvir və nüsxələrin vəziyyəti.
export async function getBookDetail(id: number) {
  const book = await prisma.book.findUnique({
    where: { id },
    include: { copies: true },
  });
  if (!book) throw notFound('Kitab');

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    description: book.description,
    coverUrl: book.coverUrl,
    totalCopies: book.copies.length,
    availableCopies: book.copies.filter((c) => c.status === 'AVAILABLE').length,
    copies: book.copies.map((c) => ({ id: c.id, inventoryNumber: c.inventoryNumber, status: c.status })),
  };
}
