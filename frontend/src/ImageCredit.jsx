function ImageCredit({ credit }) {
  return (
    <p className="image-credit">
      Source :{" "}
      {credit.url ? (
        <a href={credit.url} target="_blank" rel="noopener noreferrer">
          {credit.source}
        </a>
      ) : (
        credit.source
      )}
      {credit.license && ` – ${credit.license}`}
    </p>
  );
}

export default ImageCredit;
