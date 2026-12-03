// Script to create admin users in Supabase Auth
// Run this with: node create-admin-users.js

const { createClient } = require('@supabase/supabase-js');

// Your new Supabase project URL
const supabaseUrl = 'https://dviqdzynwapmvoerlvwg.supabase.co';

// IMPORTANT: Use the SERVICE ROLE KEY (not anon key) - get from Supabase Dashboard > Settings > API
// The service role key bypasses Row Level Security and can create users
const supabaseServiceKey = 'YOUR_SERVICE_ROLE_KEY_HERE'; // Get from Supabase Dashboard > Settings > API
const temporaryPassword = process.env.ADMIN_TEMP_PASSWORD;

if (!temporaryPassword || temporaryPassword.length < 12) {
  throw new Error('Set ADMIN_TEMP_PASSWORD to a strong temporary password before running this script.');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const adminUsers = [
  {
    email: 'ysabuwa@Ismph.org',
    password: temporaryPassword,
    full_name: 'Sabuwa Yahaya',
    state: 'Kano',
    phone: '+2348039627357',
    role: 'state_admin'
  },
  {
    email: 'mpeace@Ismph.org',
    password: temporaryPassword,
    full_name: 'Peace Micheal',
    state: 'Lagos',
    phone: '+2348033642943',
    role: 'state_admin'
  },
  {
    email: 'abako@Ismph.org',
    password: temporaryPassword,
    full_name: 'Bako Abdul Usman',
    state: 'Kaduna',
    phone: '+234806074537',
    role: 'state_admin'
  }
];

async function createAdminUsers() {
  console.log('Creating admin users...');

  for (const userData of adminUsers) {
    try {
      // Create user in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        email_confirm: true, // Auto-confirm email
        user_metadata: {
          full_name: userData.full_name,
          state: userData.state,
          role: userData.role
        }
      });

      if (authError) {
        console.error(`Error creating user ${userData.email}:`, authError);
        continue;
      }

      console.log(`✓ Created auth user: ${userData.email} (ID: ${authData.user.id})`);

      // Create profile record
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          full_name: userData.full_name,
          email: userData.email,
          role: userData.role,
          state: userData.state,
          phone: userData.phone
        });

      if (profileError) {
        console.error(`Error creating profile for ${userData.email}:`, profileError);
      } else {
        console.log(`✓ Created profile for: ${userData.full_name}`);
      }

    } catch (error) {
      console.error(`Unexpected error for ${userData.email}:`, error);
    }
  }

  console.log('\nAdmin user creation completed!');
  console.log('\nIMPORTANT: Change the temporary password immediately after first login.');
}

createAdminUsers().catch(console.error);
