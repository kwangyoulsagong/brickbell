export const SITE_NAME = 'BrickBell';
/** 검색 엔진에 알려 주는 대표 주소. 도메인은 배포할 때 정한다. */
export const SITE_URL = process.env.SITE_URL ?? 'http://localhost:4300';
/** 개인 이메일을 공개하지 않으려고 GitHub 이슈로 받는다. */
export const PHOTO_REMOVAL_URL = `https://github.com/kwangyoulsagong/brickbell/issues/new?title=${encodeURIComponent('사진 삭제 요청')}`;
