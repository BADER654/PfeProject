# GitHub Configuration for PFE Project

## Security Checklist Before Pushing

### ✅ Environment Variables
- [ ] Remove all `.env` files from git tracking
- [ ] Verify `.gitignore` includes `.env`
- [ ] Create `.env.example` with placeholder values
- [ ] Never commit API keys or passwords

### ✅ Sensitive Files
- [ ] Check uploads directory is empty or has `.gitkeep`
- [ ] Remove any database dumps
- [ ] Remove build artifacts (dist/, .next/, node_modules/)
- [ ] Remove IDE configurations if personal

### ✅ Code Review
- [ ] Remove console.log statements (except for debugging)
- [ ] Remove TODO comments that reveal sensitive info
- [ ] Check for hardcoded credentials
- [ ] Remove personal notes in comments

## Recommended Git Commands

### Initial Setup
```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Create first commit
git commit -m "feat: Initial project setup with Docker support"

# Add your remote repository
git remote add origin https://github.com/YOUR_USERNAME/PfeProject.git

# Push to GitHub
git push -u origin main
```

### Ongoing Development
```bash
# Create feature branch
git checkout -b feature/your-feature-name

# After making changes
git add .
git commit -m "feat: Add your feature description"

# Push feature branch
git push origin feature/your-feature-name

# Sync with main branch
git checkout main
git pull origin main
```

## GitHub Repository Settings

### Recommended Settings
1. **Visibility**: Public
2. **Default Branch**: main
3. **Protect main branch**:
   - Require pull request reviews
   - Require status checks to pass
   - Include administrators

### Branch Protection Rules
```
main branch:
✓ Require a pull request before merging
✓ Require approvals (1)
✓ Dismiss stale pull request approvals when new commits are pushed
✓ Require conversation resolution before merging
✓ Require status checks to pass before merging
✓ Require branches to be up to date before merging
```

## GitHub Features to Enable

### Issues
- Use issue templates
- Enable labels
- Set up issue assignment

### Projects
- Create project board
- Add columns: Todo, In Progress, Review, Done
- Link issues to project

### Actions (CI/CD)
- Enable GitHub Actions
- Set up automated testing
- Configure automated deployments

### Wiki
- Enable wiki for documentation
- Copy DOCKER_GUIDE.md to wiki
- Add architecture diagrams

### Discussions
- Enable for community questions
- Create categories: Q&A, Ideas, Show and tell

## Pull Request Template

Create `.github/PULL_REQUEST_TEMPLATE.md`:

```markdown
## Description
Please include a summary of the change and which issue is fixed.

Fixes # (issue)

## Type of change
Please delete options that are not relevant.

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## How Has This Been Tested?
Please describe the tests that you ran to verify your changes.

## Checklist:
- [ ] My code follows the style guidelines of this project
- [ ] I have performed a self-review of my own code
- [ ] I have commented my code, particularly in hard-to-understand areas
- [ ] I have made corresponding changes to the documentation
- [ ] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally with my changes
```

## Issue Templates

### Bug Report
```markdown
**Describe the bug**
A clear and concise description of what the bug is.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected behavior**
A clear and concise description of what you expected to happen.

**Screenshots**
If applicable, add screenshots to help explain your problem.

**Environment:**
 - OS: [e.g. Windows, Mac, Linux]
 - Browser: [e.g. Chrome, Firefox]
 - Version: [e.g. 22]

**Additional context**
Add any other context about the problem here.
```

### Feature Request
```markdown
**Is your feature request related to a problem? Please describe.**
A clear and concise description of what the problem is.

**Describe the solution you'd like**
A clear and concise description of what you want to happen.

**Describe alternatives you've considered**
A clear and concise description of any alternative solutions or features you've considered.

**Additional context**
Add any other context or screenshots about the feature request here.
```

## GitHub Pages (Optional)

If you want to host documentation:

1. Go to Settings > Pages
2. Source: Deploy from branch
3. Branch: main /docs folder
4. Save

## Badges for README

Add these to your README:

```markdown
![GitHub stars](https://img.shields.io/github/stars/YOUR_USERNAME/PfeProject?style=social)
![GitHub forks](https://img.shields.io/github/forks/YOUR_USERNAME/PfeProject?style=social)
![GitHub issues](https://img.shields.io/github/issues/YOUR_USERNAME/PfeProject)
![GitHub license](https://img.shields.io/github/license/YOUR_USERNAME/PfeProject)
![Docker](https://img.shields.io/badge/docker-ready-blue)
```

## Security Best Practices

1. **Enable Dependabot**: Automatically update dependencies
2. **Secret scanning**: GitHub will alert you if secrets are committed
3. **Code scanning**: Use CodeQL for security analysis
4. **Vulnerability alerts**: Get notified of vulnerable dependencies

## Collaboration Tips

1. Use meaningful commit messages
2. Keep pull requests small and focused
3. Review code promptly
4. Provide constructive feedback
5. Label issues appropriately
6. Close stale issues and PRs

## Deployment Integration

### GitHub Actions Workflow Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - name: Install backend dependencies
        run: cd backend && npm ci
      
      - name: Run backend tests
        run: cd backend && npm test
      
      - name: Install frontend dependencies
        run: cd frontend && npm ci
      
      - name: Run frontend tests
        run: cd frontend && npm test
  
  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to server
        run: echo "Deploy script goes here"
```

---

**Remember**: Always review your changes before pushing to ensure no sensitive information is accidentally committed!
