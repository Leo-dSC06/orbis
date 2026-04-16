function parseGoogleMapsUrl(url) {
  if (!url) {
    return null;
  }

  const decodedUrl = decodeURIComponent(url.trim());
  const patterns = [
    /@(-?\d+(\.\d+)?),(-?\d+(\.\d+)?)/,
    /[?&]q=(-?\d+(\.\d+)?),(-?\d+(\.\d+)?)/,
    /!3d(-?\d+(\.\d+)?)!4d(-?\d+(\.\d+)?)/,
  ];

  for (const pattern of patterns) {
    const match = decodedUrl.match(pattern);

    if (match) {
      return {
        lat: Number(match[1]),
        lng: Number(match[3]),
      };
    }
  }

  return null;
}

module.exports = {
  parseGoogleMapsUrl,
};
