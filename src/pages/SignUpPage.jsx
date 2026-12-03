import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  DatePicker,
  DatePickerInput,
  Form,
  Heading,
  NumberInput,
  RadioTile,
  Select,
  SelectItem,
  TextInput,
  TileGroup,
} from '@carbon/react';
import { ArrowLeft, ArrowRight, Checkmark, CarFront, Home } from '@carbon/icons-react';
import StepBreadcrumb from '../components/StepBreadcrumb';
import {
  formatDateForInput,
  isValidEmail,
  isValidPhone,
  isValidVIN,
  isValidZipCode,
} from '../utils/businessHelpers';
import './SignUpPage.scss';

const US_STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'],
  ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'],
  ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'],
  ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'],
  ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'],
  ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'],
  ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'],
  ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'],
  ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'],
  ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'],
  ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
];

const HOME_TYPES = [
  'Single-family home',
  'Condo',
  'Townhouse',
  'Multi-family home',
  'Mobile home',
];

const INSURANCE_OPTIONS = [
  {
    value: 'car',
    nodeId: '11152:26535',
    title: 'Car Insurance',
    description: 'Get comprehensive coverage for your vehicle',
    icons: [CarFront],
  },
  {
    value: 'home',
    nodeId: '11152:28153',
    title: 'Home Insurance',
    description: 'Protect your most important asset for your family',
    icons: [Home],
  },
  {
    value: 'both',
    nodeId: '11152:28154',
    title: 'Both Home and Car',
    description: 'Insure both and get bundle savings',
    icons: [CarFront, Home],
  },
];

const CURRENT_YEAR = new Date().getFullYear();

const range = (from, to) => {
  const years = [];
  for (let year = from; year >= to; year--) years.push(String(year));
  return years;
};

const CAR_YEARS = range(CURRENT_YEAR + 1, 1990);
const HOME_YEARS = range(CURRENT_YEAR, 1800);

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  streetAddress: '',
  city: '',
  state: '',
  zipCode: '',
  insuranceType: '',
  carMake: '',
  carModel: '',
  carYear: '',
  carMileage: '',
  carMilesPerYear: '',
  carVin: '',
  homeType: '',
  homeYear: '',
  homeSquareFeet: '',
  homeValue: '',
};

const REQUIRED = 'Required';

const isValidDateInput = (value) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return false;
  const [, month, day, year] = match.map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= new Date()
  );
};

const validators = {
  personal: (d) => {
    const errors = {};
    if (!d.firstName.trim()) errors.firstName = REQUIRED;
    if (!d.lastName.trim()) errors.lastName = REQUIRED;
    if (!d.email.trim()) errors.email = REQUIRED;
    else if (!isValidEmail(d.email)) errors.email = 'Enter a valid email address';
    if (!d.phone.trim()) errors.phone = REQUIRED;
    else if (!isValidPhone(d.phone)) errors.phone = 'Enter a 10-digit phone number';
    if (!d.dateOfBirth) errors.dateOfBirth = REQUIRED;
    else if (!isValidDateInput(d.dateOfBirth)) errors.dateOfBirth = 'Enter a valid date (mm/dd/yyyy)';
    return errors;
  },
  address: (d) => {
    const errors = {};
    if (!d.streetAddress.trim()) errors.streetAddress = REQUIRED;
    if (!d.city.trim()) errors.city = REQUIRED;
    if (!d.state) errors.state = REQUIRED;
    if (!d.zipCode.trim()) errors.zipCode = REQUIRED;
    else if (!isValidZipCode(d.zipCode)) errors.zipCode = 'Enter a 5 or 9 digit zip code';
    return errors;
  },
  insurance: (d) => (d.insuranceType ? {} : { insuranceType: 'Select a coverage type to continue' }),
  car: (d) => {
    const errors = {};
    if (!d.carMake.trim()) errors.carMake = REQUIRED;
    if (!d.carModel.trim()) errors.carModel = REQUIRED;
    if (!d.carYear) errors.carYear = REQUIRED;
    if (d.carVin && !isValidVIN(d.carVin)) errors.carVin = 'VIN must be 17 characters (no I, O, or Q)';
    return errors;
  },
  home: (d) => {
    const errors = {};
    if (!d.homeType) errors.homeType = REQUIRED;
    if (!d.homeYear) errors.homeYear = REQUIRED;
    if (d.homeSquareFeet === '' || d.homeSquareFeet === undefined) errors.homeSquareFeet = REQUIRED;
    return errors;
  },
};

/**
 * SignUpPage - Multi-step sign-up flow
 * Steps: Personal Info -> Address -> Insurance Type -> Car Details (car/both) -> Home Details (home/both)
 */
export default function SignUpPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const steps = useMemo(() => {
    const base = [
      { key: 'personal', label: 'Personal' },
      { key: 'address', label: 'Address' },
      { key: 'insurance', label: 'Coverage' },
    ];
    const { insuranceType } = formData;
    if (insuranceType === 'car' || insuranceType === 'both') {
      base.push({ key: 'car', label: 'Car' });
    }
    if (insuranceType === 'home' || insuranceType === 'both') {
      base.push({ key: 'home', label: 'Home' });
    }
    if (!insuranceType) {
      base.push({ key: 'details', label: 'Details' });
    }
    return base;
  }, [formData.insuranceType]);

  const stepKey = steps[currentStep].key;
  const isLastStep = currentStep === steps.length - 1;

  const update = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const fieldProps = (field) => ({
    value: formData[field],
    onChange: (e) => update(field, e.target.value),
    invalid: !!errors[field],
    invalidText: errors[field],
  });

  const numberProps = (field) => ({
    value: formData[field],
    allowEmpty: true,
    min: 0,
    onChange: (_e, { value }) => update(field, value),
    invalid: !!errors[field],
    invalidText: errors[field],
  });

  const goToTop = () => window.scrollTo(0, 0);

  const handleNext = () => {
    const validate = validators[stepKey];
    const stepErrors = validate ? validate(formData) : {};
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return;

    if (isLastStep) {
      console.log('Sign up submitted:', formData);
      navigate('/dashboard');
      return;
    }
    setCurrentStep((prev) => prev + 1);
    goToTop();
  };

  const handleBack = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 0));
    goToTop();
  };

  const renderStepContent = () => {
    switch (stepKey) {
      case 'personal':
        return (
          <StepSection
            nodeId="11148:21215"
            title="Personal Information"
            description="Let's start with some basic information about you."
          >
            <Form onSubmit={(e) => e.preventDefault()}>
              <TextInput
                id="first-name"
                labelText="First Name"
                placeholder="Enter your first name"
                autoComplete="given-name"
                {...fieldProps('firstName')}
              />
              <TextInput
                id="last-name"
                labelText="Last Name"
                placeholder="Enter your last name"
                autoComplete="family-name"
                {...fieldProps('lastName')}
              />
              <TextInput
                id="email"
                type="email"
                labelText="Email Address"
                placeholder="your.email@example.com"
                autoComplete="email"
                {...fieldProps('email')}
              />
              <TextInput
                id="phone"
                type="tel"
                labelText="Phone Number"
                placeholder="(555) 123-4567"
                autoComplete="tel"
                {...fieldProps('phone')}
              />
              <DatePicker
                datePickerType="single"
                dateFormat="m/d/Y"
                maxDate={formatDateForInput(new Date())}
                onChange={(dates) => update('dateOfBirth', formatDateForInput(dates?.[0] || ''))}
              >
                <DatePickerInput
                  id="date-of-birth"
                  labelText="Date of Birth"
                  placeholder="mm/dd/yyyy"
                  value={formData.dateOfBirth}
                  onChange={(e) => update('dateOfBirth', e.target.value)}
                  invalid={!!errors.dateOfBirth}
                  invalidText={errors.dateOfBirth}
                />
              </DatePicker>
            </Form>
          </StepSection>
        );

      case 'address':
        return (
          <StepSection nodeId="11152:24757" title="Your Address" description="Let us know where you live">
            <Form onSubmit={(e) => e.preventDefault()}>
              <TextInput
                id="street-address"
                labelText="Street Address"
                placeholder="123 Main Street"
                autoComplete="street-address"
                {...fieldProps('streetAddress')}
              />
              <TextInput
                id="city"
                labelText="City"
                placeholder="Your city"
                autoComplete="address-level2"
                {...fieldProps('city')}
              />
              <div className="signup-field--half">
                <Select id="state" labelText="State" {...fieldProps('state')}>
                  <SelectItem value="" text="" />
                  {US_STATES.map(([code, name]) => (
                    <SelectItem key={code} value={code} text={name} />
                  ))}
                </Select>
              </div>
              <TextInput
                id="zip-code"
                labelText="Zip"
                placeholder="12345"
                autoComplete="postal-code"
                {...fieldProps('zipCode')}
              />
            </Form>
          </StepSection>
        );

      case 'insurance':
        return (
          <StepSection
            nodeId="11152:26357"
            title="What Will You Insure"
            description="Which insurance coverage are you looking for"
          >
            <TileGroup
              legend="Insurance type"
              name="insurance-type"
              valueSelected={formData.insuranceType}
              onChange={(value) => update('insuranceType', value)}
              className="signup-insurance-tiles"
            >
              {INSURANCE_OPTIONS.map(({ value, nodeId, title, description, icons }) => (
                <RadioTile key={value} id={`insurance-${value}`} value={value} data-node-id={nodeId}>
                  <span className="signup-insurance-tile">
                    <span className="signup-insurance-tile__icons" aria-hidden="true">
                      {icons.map((Icon, i) => (
                        <Icon key={i} size={32} />
                      ))}
                    </span>
                    <span className="signup-insurance-tile__text">
                      <span className="signup-insurance-tile__title">{title}</span>
                      <span className="signup-insurance-tile__description">{description}</span>
                    </span>
                  </span>
                </RadioTile>
              ))}
            </TileGroup>
            {errors.insuranceType && (
              <p className="signup-error" role="alert">
                {errors.insuranceType}
              </p>
            )}
          </StepSection>
        );

      case 'car':
        return (
          <StepSection nodeId="11155:66617" title="Car Details" description="Tell us about your car">
            <Form onSubmit={(e) => e.preventDefault()}>
              <TextInput
                id="car-make"
                labelText="Make"
                placeholder="e.g. Toyota, Ford"
                {...fieldProps('carMake')}
              />
              <TextInput
                id="car-model"
                labelText="Model"
                placeholder="e.g. Corolla, Bronco"
                {...fieldProps('carModel')}
              />
              <Select id="car-year" labelText="Year" {...fieldProps('carYear')}>
                <SelectItem value="" text="" />
                {CAR_YEARS.map((year) => (
                  <SelectItem key={year} value={year} text={year} />
                ))}
              </Select>
              <NumberInput id="car-mileage" label="Mileage" {...numberProps('carMileage')} />
              <NumberInput
                id="car-miles-per-year"
                label="Miles driven per year"
                {...numberProps('carMilesPerYear')}
              />
              <TextInput
                id="car-vin"
                labelText="VIN (optional)"
                helperText="17 digits"
                maxLength={17}
                {...fieldProps('carVin')}
                onChange={(e) => update('carVin', e.target.value.toUpperCase())}
              />
            </Form>
          </StepSection>
        );

      case 'home':
        return (
          <StepSection nodeId="11155:70562" title="Home Details" description="Tell us about your home">
            <Form onSubmit={(e) => e.preventDefault()}>
              <Select id="home-type" labelText="Home Type" {...fieldProps('homeType')}>
                <SelectItem value="" text="" />
                {HOME_TYPES.map((type) => (
                  <SelectItem key={type} value={type} text={type} />
                ))}
              </Select>
              <Select id="home-year" labelText="Year Built" {...fieldProps('homeYear')}>
                <SelectItem value="" text="" />
                {HOME_YEARS.map((year) => (
                  <SelectItem key={year} value={year} text={year} />
                ))}
              </Select>
              <NumberInput
                id="home-square-feet"
                label="Square Feet"
                helperText="We'll confirm this more accurately later"
                {...numberProps('homeSquareFeet')}
              />
              <NumberInput
                id="home-value"
                label="Estimated Home Value"
                helperText="We'll confirm this more accurately later"
                {...numberProps('homeValue')}
              />
            </Form>
          </StepSection>
        );

      default:
        return null;
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-page__container">
        <header className="signup-banner" data-node-id="11148:21186">
          <Heading className="signup-banner__title">Sign Up for InsureCo</Heading>
          <p className="signup-banner__subtitle">
            Get started with your insurance coverage in just a few steps
          </p>
        </header>

        <div className="signup-progress" data-node-id="11148:21190">
          <StepBreadcrumb steps={steps} currentIndex={currentStep} spaceEqually={false} />
        </div>

        <section className="signup-card" data-node-id="11148:21214">
          {renderStepContent()}

          <div className="signup-actions">
            {stepKey === 'car' && (
              <Button kind="tertiary" onClick={() => navigate('/')}>
                Cancel
              </Button>
            )}
            {currentStep > 0 && (
              <Button kind="secondary" renderIcon={ArrowLeft} onClick={handleBack}>
                Back
              </Button>
            )}
            <Button
              kind="primary"
              renderIcon={isLastStep ? Checkmark : ArrowRight}
              onClick={handleNext}
            >
              {isLastStep ? 'Create Account' : 'Next'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function StepSection({ nodeId, title, description, children }) {
  return (
    <div className="signup-step" data-node-id={nodeId}>
      <div className="signup-step__header">
        <Heading className="signup-step__title">{title}</Heading>
      </div>
      <p className="signup-step__description">{description}</p>
      {children}
    </div>
  );
}
