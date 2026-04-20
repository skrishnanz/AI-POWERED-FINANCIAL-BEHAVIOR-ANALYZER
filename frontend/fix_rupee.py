import os
import glob

def fix_rupee():
    src_dir = os.path.join(os.path.dirname(__file__), 'src')
    jsx_files = glob.glob(os.path.join(src_dir, '**', '*.jsx'), recursive=True)
    js_files = glob.glob(os.path.join(src_dir, '**', '*.js'), recursive=True)
    
    count = 0
    for filepath in jsx_files + js_files:
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            if '₹' in content:
                content = content.replace('₹', '\\u20b9')
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(content)
                count += 1
                print(f"Fixed {filepath}")
        except Exception as e:
            pass

    print(f"Total files updated: {count}")

if __name__ == '__main__':
    fix_rupee()
