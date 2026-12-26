const chapters = [
  { id: 1, name: '办公室', first: 1, last: 50, reward: 120 },
  { id: 2, name: '大厂', first: 51, last: 70, reward: 180 },
  { id: 3, name: '夜班', first: 71, last: 90, reward: 240 },
];

function chapterOf(id) {
  return chapters.find(chapter => id >= chapter.first && id <= chapter.last) || chapters[0];
}

module.exports = { chapters, chapterOf };
