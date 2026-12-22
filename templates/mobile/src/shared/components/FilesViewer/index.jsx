export default function FilesViewer({ files = [] }) {
  if (!files.length) return <span>—</span>;
  return (
    <div className="flex flex-wrap gap-2">
      {files.map(file => (
        <a key={file._id} href={file.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>
          {file.type?.startsWith('image/')
            ? <img src={file.url} alt={file.name} className="w-20 h-20 object-cover rounded" />
            : <span className="underline">{file.name}</span>}
        </a>
      ))}
    </div>
  );
}
