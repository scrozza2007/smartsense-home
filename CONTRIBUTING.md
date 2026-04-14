# Contributing to SmartSense Home

Thank you for your interest in contributing to SmartSense Home! 🎉

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/yourusername/smartsense-home/issues)
2. If not, create a new issue with:
   - Clear title and description
   - Steps to reproduce
   - Expected vs actual behavior
   - System information (OS, PHP version, ESP32 board)
   - Screenshots if applicable

### Suggesting Features

1. Check [existing feature requests](https://github.com/yourusername/smartsense-home/issues?q=is%3Aissue+label%3Aenhancement)
2. Create new issue with `[Feature Request]` prefix
3. Describe the feature and use cases
4. Explain why this feature would be useful

### Pull Requests

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Make** your changes
4. **Test** thoroughly
5. **Commit** with clear messages (`git commit -m 'Add amazing feature'`)
6. **Push** to your fork (`git push origin feature/amazing-feature`)
7. **Open** a Pull Request

### Code Style

**PHP:**
- PSR-12 coding standard
- Use descriptive variable names
- Add PHPDoc comments for functions
- Keep functions small and focused

**JavaScript:**
- ES6+ syntax
- Semicolons required
- 4-space indentation
- Descriptive function/variable names

**C++ (Arduino):**
- Follow Arduino style guide
- Comment complex logic
- Use descriptive constant names

### Testing

Before submitting:
- Test on fresh XAMPP installation
- Test API endpoints with curl/Postman
- Test ESP32 code on actual hardware
- Check browser console for errors
- Verify database migrations work

### Documentation

If your PR changes behavior:
- Update relevant documentation in `docs/`
- Update README.md if needed
- Add code comments for complex logic

## Development Setup

```bash
# Clone your fork
git clone https://github.com/scrozza2007/smartsense-home.git
cd smartsense-home

# Create feature branch
git checkout -b feature/my-feature

# Make changes and test

# Commit
git add .
git commit -m "Description of changes"

# Push
git push origin feature/my-feature
```

## Areas for Contribution

- 🐛 Bug fixes
- ✨ New features
- 📝 Documentation improvements
- 🎨 UI/UX enhancements
- 🔒 Security improvements
- ⚡ Performance optimizations
- 🌐 Translations
- 🧪 Tests

## Questions?

Feel free to ask in:
- [Discussions](https://github.com/yourusername/smartsense-home/discussions)
- [Issues](https://github.com/yourusername/smartsense-home/issues)

## Code of Conduct

Be respectful and constructive. We're all here to learn and improve!

---

Thank you for contributing! 🙏
