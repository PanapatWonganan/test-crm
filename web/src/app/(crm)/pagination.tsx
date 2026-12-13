import Link from "next/link";

export function Pagination({ page, pageCount, path, anchor = "" }: {
  page: number;
  pageCount: number;
  path: string;
  anchor?: string;
}) {
  if (pageCount < 2) return null;
  return (
    <div className="table-footer">
      <p>หน้า {page} จาก {pageCount}</p>
      <nav className="pagination" aria-label="หน้ารายการ">
        {page > 1 && <Link className="button" href={`${path}?page=${page - 1}${anchor}`}>ก่อนหน้า</Link>}
        {page < pageCount && <Link className="button" href={`${path}?page=${page + 1}${anchor}`}>ถัดไป</Link>}
      </nav>
    </div>
  );
}
