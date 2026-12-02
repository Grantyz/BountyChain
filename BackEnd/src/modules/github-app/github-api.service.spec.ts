import { parseClosingIssueNumbers } from './github-api.service';

describe('parseClosingIssueNumbers', () => {
  it('extracts issue numbers from closing keywords', () => {
    expect(
      parseClosingIssueNumbers(
        'This adds the feature.\n\nCloses #4\nFixes #12\nresolved: #9',
      ),
    ).toEqual([4, 12, 9]);
  });

  it('does not duplicate repeated references', () => {
    expect(parseClosingIssueNumbers('Closes #4 and closes #4')).toEqual([4]);
  });

  it('ignores plain references without a closing keyword', () => {
    expect(parseClosingIssueNumbers('Related to #4 and #5')).toEqual([]);
  });

  it('returns an empty list for a missing body', () => {
    expect(parseClosingIssueNumbers(null)).toEqual([]);
    expect(parseClosingIssueNumbers(undefined)).toEqual([]);
  });
});
