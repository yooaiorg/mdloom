export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // 允许中文等非 ASCII 字符的提交信息
    'subject-case': [0],
    'header-max-length': [2, 'always', 100],
  },
}
